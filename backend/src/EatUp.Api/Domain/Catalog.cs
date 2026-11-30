using System.Text.Json;
using System.Text.Json.Serialization;

namespace EatUp.Api.Domain;

public record Ingredient(
    string Key,
    string Name,
    string[] Aliases,
    string Category,
    Allergen[] Allergens,
    AnimalProduct Animal,
    Dictionary<StorageLocation, int> ShelfLifeDays,
    int? OpenedShelfLifeDays,
    StorageLocation? OpenedLocation = null,
    // JsonRequired: a forgotten kind would otherwise load as use by and send good food to the bin unnoticed.
    [property: JsonRequired] ExpiryKind ExpiryKind = ExpiryKind.UseBy,
    // Best-before food only: days past its date still worth a look, smell and taste, by where it is kept.
    Dictionary<StorageLocation, int>? CheckDaysPastBestBefore = null);

public record RecipeIngredient(string Key, bool Optional = false);

/// <summary>
/// Per-serving facts for the weekly health feedback. VegetablePortions counts about 100 g of the vegetables, fruit or
/// berries the recipe lists, optional ones included, but not potatoes (as in "5 a day"). Fast food is a mark on the planned
/// meal, not a recipe fact: the catalogue's recipes are all home-cooked.
/// </summary>
// JsonRequired: a forgotten field would otherwise load as None, false or 0 and skew the feedback unnoticed.
public record NutritionTags(
    [property: JsonRequired] ProteinSource Protein,
    [property: JsonRequired] bool Omega3,
    [property: JsonRequired] int VegetablePortions);

public record Recipe(
    string Key,
    string Title,
    string Description,
    int Minutes,
    RecipeIngredient[] Ingredients,
    string[] Steps,
    NutritionTags Nutrition);

public record IngredientText(string Name, string[] Aliases);

public record RecipeText(string Title, string Description, string[] Steps);

/// <summary>One language's names and recipe texts, keyed by ingredient and recipe key.</summary>
public record CatalogTranslation(Dictionary<string, IngredientText> Ingredients, Dictionary<string, RecipeText> Recipes);

/// <summary>
/// Read-only ingredient and recipe catalogue, loaded from <c>Seed/catalog.json</c> (English)
/// plus one <c>Seed/catalog.{Language}.json</c> per translation.
/// </summary>
public class Catalog
{
    private readonly Dictionary<string, Ingredient> _byKey;
    private readonly Dictionary<string, Recipe> _recipesByKey;
    private readonly IReadOnlyDictionary<Language, CatalogTranslation> _translations;
    private readonly List<Alias> _aliases;

    // Compound words put the food last ("lettmelk", "kevytmaito"), so Nordic aliases also match a word's ending.
    // Short ones don't: "mel" (flour) would match "caramel"; list their compounds ("rugmel") as aliases instead.
    private record Alias(Ingredient Ingredient, string Words, bool MatchesWordEnding);
    private const int MinWordEndingLength = 4;

    public Catalog(IReadOnlyList<Ingredient> ingredients, IReadOnlyList<Recipe> recipes,
        IReadOnlyDictionary<Language, CatalogTranslation>? translations = null)
    {
        Ingredients = ingredients;
        Recipes = recipes;
        _byKey = ingredients.ToDictionary(i => i.Key, StringComparer.OrdinalIgnoreCase);
        _recipesByKey = recipes.ToDictionary(r => r.Key, StringComparer.OrdinalIgnoreCase);
        _translations = translations ?? new Dictionary<Language, CatalogTranslation>();

        ThrowOnUnknownKeys();
        ThrowOnUntaggedRecipes();
        ThrowOnUnclearExpiry();
        _aliases =ingredients.SelectMany(AliasesOf).Where(a => a.Words.Length > 0).ToList();
    }

    public IReadOnlyList<Ingredient> Ingredients { get; }
    public IReadOnlyList<Recipe> Recipes { get; }

    public Ingredient? Find(string? key) => key is not null && _byKey.TryGetValue(key, out var i) ? i : null;

    public Recipe? FindRecipe(string? key) => key is not null && _recipesByKey.TryGetValue(key, out var r) ? r : null;

    /// <summary>Best catalogue match for free text in any language, e.g. "Free-range eggs" → egg, "Tine lettmelk" → milk.</summary>
    public Ingredient? Match(string name)
    {
        var text = Words(name);
        if (FindByName(text) is { } exact) return exact;

        // Longest alias wins, so "coconut milk" beats "milk" and "peanut butter" isn't butter.
        var words = text.Split(' ');
        var padded = $" {text} ";
        var plantBased = IsPlantBased(words);
        return _aliases
            .Where(a => !(plantBased && a.Ingredient.Animal == AnimalProduct.Dairy))
            .Where(a => padded.Contains($" {a.Words} ") || (a.MatchesWordEnding && words.Any(w => w.EndsWith(a.Words))))
            .OrderByDescending(a => a.Words.Length)
            .Select(a => a.Ingredient)
            .FirstOrDefault();
    }

    // Oat milk, soyamelk, kauramaito and plantesmør are not dairy, so they must not become milk or butter.
    private static readonly string[] PlantMarkers =
        ["soy", "soj", "soij", "oat", "havre", "kaura", "almond", "mandel", "mantel", "rice", "rismelk", "riisi", "plant", "kasvi", "vegan", "vegaan"];

    private static bool IsPlantBased(string[] words) => words.Any(w => PlantMarkers.Any(w.StartsWith));

    /// <summary>Ingredient whose name or alias, in any language, is exactly this text (ignoring case).</summary>
    public Ingredient? FindByName(string text)
    {
        var words = Words(text);
        return _aliases.FirstOrDefault(a => a.Words == words)?.Ingredient;
    }

    /// <summary>
    /// Ingredients with a word in their name or alias, in any language, starting with the query ("milk" → Coconut milk),
    /// named in the given language and listing every alias, so a name typed in another language still resolves.
    /// </summary>
    public IEnumerable<Ingredient> Search(string? query, Language language)
    {
        var words = Words(query ?? "");
        var matches = words.Length == 0
            ? Ingredients
            : Ingredients.Where(i => AliasesOf(i).Any(a => a.Words.StartsWith(words) || a.Words.Contains($" {words}")));
        return matches.Select(i => i with { Name = NameOf(i, language), Aliases = AliasesOf(i).Select(a => a.Words).Distinct().ToArray() });
    }

    public string NameOf(Ingredient ingredient, Language language) =>
        Translation(language)?.Ingredients.GetValueOrDefault(ingredient.Key)?.Name ?? ingredient.Name;

    public RecipeText TextOf(Recipe recipe, Language language) =>
        Translation(language)?.Recipes.GetValueOrDefault(recipe.Key)
        ?? new RecipeText(recipe.Title, recipe.Description, recipe.Steps);

    private CatalogTranslation? Translation(Language language) => _translations.GetValueOrDefault(language);

    private IEnumerable<Alias> AliasesOf(Ingredient ingredient)
    {
        foreach (var english in ingredient.Aliases.Prepend(ingredient.Name))
            yield return new Alias(ingredient, Words(english), MatchesWordEnding: false);

        foreach (var translation in _translations.Values)
        {
            if (translation.Ingredients.GetValueOrDefault(ingredient.Key) is not { } text) continue;
            foreach (var alias in text.Aliases.Prepend(text.Name))
                yield return new Alias(ingredient, Words(alias), MatchesWordEnding: alias.Length >= MinWordEndingLength);
        }
    }

    private static string Words(string s) =>
        string.Join(' ', s.ToLowerInvariant().Split([' ', '-'], StringSplitOptions.RemoveEmptyEntries));

    private void ThrowOnUnknownKeys()
    {
        var recipeKeys = Recipes.Select(r => r.Key).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var unknown = Recipes.SelectMany(r => r.Ingredients).Select(i => i.Key).Where(k => !_byKey.ContainsKey(k))
            .Concat(_translations.Values.SelectMany(t => t.Ingredients.Keys).Where(k => !_byKey.ContainsKey(k)))
            .Concat(_translations.Values.SelectMany(t => t.Recipes.Keys).Where(k => !recipeKeys.Contains(k)))
            .Distinct()
            .ToList();
        if (unknown.Count > 0)
            throw new InvalidOperationException($"Catalogue references unknown keys: {string.Join(", ", unknown)}");
    }

    private void ThrowOnUntaggedRecipes()
    {
        var untagged = Recipes.Where(r => r.Nutrition is null).Select(r => r.Key).ToList();
        if (untagged.Count > 0)
            throw new InvalidOperationException($"Recipes without nutrition tags: {string.Join(", ", untagged)}");
    }

    private void ThrowOnUnclearExpiry()
    {
        var unclear = Ingredients.Where(i => !HasClearExpiry(i)).Select(i => i.Key).ToList();
        if (unclear.Count > 0)
            throw new InvalidOperationException(
                $"Best-before food needs days worth checking above zero, and use-by food none: {string.Join(", ", unclear)}");
    }

    private static bool HasClearExpiry(Ingredient ingredient) => ingredient.ExpiryKind switch
    {
        ExpiryKind.BestBefore => ingredient.CheckDaysPastBestBefore is { Count: > 0 } days && days.Values.All(d => d > 0),
        ExpiryKind.UseBy => ingredient.CheckDaysPastBestBefore is null,
        _ => false,
    };

    public static Catalog Load(string path)
    {
        var file = Read<CatalogFile>(path);
        var translations = Enum.GetValues<Language>()
            .Select(language => (language, path: Path.ChangeExtension(path, $"{language}.json")))
            .Where(x => File.Exists(x.path))
            .ToDictionary(x => x.language, x => Read<CatalogTranslation>(x.path));
        return new Catalog(file.Ingredients, file.Recipes, translations);
    }

    private static T Read<T>(string path)
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };
        return JsonSerializer.Deserialize<T>(File.ReadAllText(path), options)
            ?? throw new InvalidOperationException($"Could not read catalogue file {path}");
    }

    private record CatalogFile(List<Ingredient> Ingredients, List<Recipe> Recipes);
}
