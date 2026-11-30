namespace EatUp.Api.Domain;

public enum WeeklyFeedbackKind { NoOmega3, LowProteinDays, FastFood, RedMeat }

/// <summary>Foods the feedback can suggest; the app names them in the user's language.</summary>
public enum FoodSuggestion { OilyFish, Walnuts, Flaxseed, ChiaSeeds, Legumes, Eggs, Dairy }

/// <summary>
/// One point of feedback on a planned week. <see cref="Count"/> is days for <see cref="WeeklyFeedbackKind.LowProteinDays"/>,
/// meals for <see cref="WeeklyFeedbackKind.FastFood"/> and <see cref="WeeklyFeedbackKind.RedMeat"/>, and 0 otherwise;
/// <see cref="Swap"/> is how many red-meat meals to swap.
/// </summary>
public record WeeklyFeedback(WeeklyFeedbackKind Kind, int Count, int Swap, IReadOnlyList<FoodSuggestion> Suggestions);

/// <summary>Rule-based health and plant-forward feedback on a week of planned meals, from the recipes' nutrition tags.</summary>
public static class WeeklyFeedbackRules
{
    public const int LowProteinDaysAllowed = 1;
    public const int FastFoodMealsAllowed = 2;
    public const int RedMeatMealsAllowed = 3;

    // Beans can be soy, and peanut and lupin are legumes that cross-react, so any of those allergies rules legumes out.
    private static readonly Dictionary<FoodSuggestion, (AnimalProduct Animal, Allergen[] Allergens)> Foods = new()
    {
        [FoodSuggestion.OilyFish] = (AnimalProduct.Fish, [Allergen.Fish]),
        [FoodSuggestion.Walnuts] = (AnimalProduct.None, [Allergen.TreeNuts]),
        [FoodSuggestion.Flaxseed] = (AnimalProduct.None, []),
        [FoodSuggestion.ChiaSeeds] = (AnimalProduct.None, []),
        [FoodSuggestion.Legumes] = (AnimalProduct.None, [Allergen.Soy, Allergen.Peanuts, Allergen.Lupin]),
        [FoodSuggestion.Eggs] = (AnimalProduct.Egg, [Allergen.Eggs]),
        [FoodSuggestion.Dairy] = (AnimalProduct.Dairy, [Allergen.Milk]),
    };

    // Tags is null for free text and for a recipe that has left the catalogue: only its fast-food mark can be judged.
    private record MealNutrition(DateOnly Date, bool FastFood, NutritionTags? Tags);

    public static IReadOnlyList<WeeklyFeedback> Analyse(IEnumerable<MealChoice> meals, UserProfile profile, Catalog catalog)
    {
        var week = meals.Select(m => new MealNutrition(m.Date, m.FastFood, catalog.FindRecipe(m.RecipeKey)?.Nutrition)).ToList();
        var dishes = week.Select(m => m.Tags).OfType<NutritionTags>().ToList();

        WeeklyFeedback?[] feedback = [NoOmega3(dishes, profile), LowProteinDays(week, profile), FastFood(week), RedMeat(dishes, profile)];
        return feedback.OfType<WeeklyFeedback>().ToList();
    }

    // Without recipes there is nothing to say about omega-3, rather than "none this week".
    private static WeeklyFeedback? NoOmega3(List<NutritionTags> dishes, UserProfile profile)
    {
        if (dishes.Count == 0 || dishes.Any(d => d.Omega3)) return null;
        var sources = Suitable(profile, FoodSuggestion.OilyFish, FoodSuggestion.Walnuts, FoodSuggestion.Flaxseed, FoodSuggestion.ChiaSeeds);
        return new(WeeklyFeedbackKind.NoOmega3, 0, 0, sources);
    }

    // A day counts only when every meal on it is a recipe without a protein source: free text may well have one.
    private static WeeklyFeedback? LowProteinDays(List<MealNutrition> week, UserProfile profile)
    {
        var days = week.GroupBy(m => m.Date).Count(day => day.All(m => m.Tags is { Protein: ProteinSource.None }));
        if (days <= LowProteinDaysAllowed) return null;
        return new(WeeklyFeedbackKind.LowProteinDays, days, 0, Suitable(profile, FoodSuggestion.Legumes, FoodSuggestion.Eggs, FoodSuggestion.Dairy));
    }

    private static WeeklyFeedback? FastFood(List<MealNutrition> week)
    {
        var meals = week.Count(m => m.FastFood);
        if (meals <= FastFoodMealsAllowed) return null;
        return new(WeeklyFeedbackKind.FastFood, meals, 0, []);
    }

    private static WeeklyFeedback? RedMeat(List<NutritionTags> dishes, UserProfile profile)
    {
        var meals = dishes.Count(d => d.Protein is ProteinSource.RedMeat or ProteinSource.ProcessedMeat);
        if (meals <= RedMeatMealsAllowed) return null;
        return new(WeeklyFeedbackKind.RedMeat, meals, meals - RedMeatMealsAllowed, Suitable(profile, FoodSuggestion.Legumes));
    }

    private static FoodSuggestion[] Suitable(UserProfile profile, params FoodSuggestion[] foods) =>
        foods.Where(food => Fits(Foods[food], profile)).ToArray();

    private static bool Fits((AnimalProduct Animal, Allergen[] Allergens) food, UserProfile profile) =>
        SuggestionEngine.IsSuitable([food.Animal], profile.Diet) && !food.Allergens.Any(profile.Allergens.Contains);
}
