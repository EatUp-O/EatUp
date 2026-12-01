namespace EatUp.Api.Domain;

/// <summary>What the user wants to eat in one slot: a catalogue recipe or free text, never both, and whether it is fast food.</summary>
public record MealChoice(DateOnly Date, MealSlot Slot, string? RecipeKey, string? FreeText, bool FastFood = false);

public static class MealPlanning
{
    public const int MaxFreeTextLength = 200;

    public static DateOnly WeekStart(DateOnly date) => date.AddDays(-DaysSinceMonday(date.DayOfWeek));

    /// <summary>The recipes the planner offers: those that fit the user's diet and allergies.</summary>
    public static IReadOnlyList<Recipe> RecipesFor(Catalog catalog, UserProfile profile) =>
        catalog.Recipes.Where(r => SuggestionEngine.Fits(r, profile, catalog)).ToList();

    /// <summary>Blank text counts as missing, and a known recipe key takes the catalogue's spelling.</summary>
    public static MealChoice Normalize(MealChoice choice, Catalog catalog) => choice with
    {
        RecipeKey = catalog.FindRecipe(choice.RecipeKey)?.Key ?? NullIfBlank(choice.RecipeKey),
        FreeText = NullIfBlank(choice.FreeText?.Trim()),
    };

    /// <summary>Errors by field name; empty when the choice can be stored in the week starting <paramref name="weekStart"/>.</summary>
    public static IReadOnlyDictionary<string, string[]> Validate(MealChoice choice, DateOnly weekStart, Catalog catalog)
    {
        var errors = new Dictionary<string, string[]>();
        if (!Enum.IsDefined(choice.Slot)) errors["slot"] = ["Unknown slot."];
        if (WeekStart(choice.Date) != weekStart) errors["date"] = [$"Date must be in the week starting {weekStart:yyyy-MM-dd}."];
        if (MealError(choice, catalog) is { } meal) errors[meal.Field] = [meal.Message];
        return errors;
    }

    private static (string Field, string Message)? MealError(MealChoice choice, Catalog catalog) => choice switch
    {
        { RecipeKey: not null, FreeText: not null } => ("meal", "Choose a recipe or free text, not both."),
        { RecipeKey: null, FreeText: null } => ("meal", "Choose a recipe or write what you'll eat."),
        { RecipeKey: { } key } when catalog.FindRecipe(key) is null => ("recipeKey", "Unknown recipe."),
        { FreeText.Length: > MaxFreeTextLength } => ("freeText", $"Free text can be at most {MaxFreeTextLength} characters."),
        _ => null,
    };

    private static int DaysSinceMonday(DayOfWeek day) => ((int)day + 6) % 7;

    private static string? NullIfBlank(string? text) => string.IsNullOrWhiteSpace(text) ? null : text;
}
