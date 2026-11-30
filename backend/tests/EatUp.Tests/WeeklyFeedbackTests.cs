using EatUp.Api.Domain;
using static EatUp.Tests.TestCatalog;

namespace EatUp.Tests;

public class WeeklyFeedbackTests
{
    private static readonly DateOnly Monday = new(2026, 11, 30);

    private static readonly Catalog Dishes = new([],
    [
        Dish("lentil-soup", ProteinSource.Legumes),
        Dish("salmon", ProteinSource.Fish, omega3: true),
        Dish("plain-pasta", ProteinSource.None),
        Dish("steak", ProteinSource.RedMeat),
        Dish("sausages", ProteinSource.ProcessedMeat),
    ]);

    [Fact]
    public void An_empty_week_gets_no_feedback() =>
        Assert.Empty(Analyse(new UserProfile()));

    [Fact]
    public void Free_text_meals_are_not_judged() =>
        Assert.Empty(Analyse(new UserProfile(), Note(0, "pizza"), Note(1, "takeaway burger"), Note(2, "white bread")));

    [Fact]
    public void A_week_without_omega3_suggests_oily_fish_and_plant_sources()
    {
        var feedback = Single(Analyse(new UserProfile(), Meal(0, "lentil-soup")), WeeklyFeedbackKind.NoOmega3);

        Assert.Equal([FoodSuggestion.OilyFish, FoodSuggestion.Walnuts, FoodSuggestion.Flaxseed, FoodSuggestion.ChiaSeeds], feedback.Suggestions);
    }

    [Fact]
    public void One_omega3_meal_covers_the_week() =>
        Assert.Empty(Analyse(new UserProfile(), Meal(0, "salmon"), Meal(1, "lentil-soup")));

    [Fact]
    public void Two_days_whose_meals_all_lack_protein_are_flagged()
    {
        var week = Analyse(new UserProfile(),
            Meal(0, "plain-pasta"),
            Meal(1, "plain-pasta", MealSlot.Lunch), Meal(1, "plain-pasta"),
            Meal(2, "plain-pasta", MealSlot.Lunch), Meal(2, "lentil-soup"),
            Meal(3, "salmon"));

        var feedback = Single(week, WeeklyFeedbackKind.LowProteinDays);
        Assert.Equal(2, feedback.Count);
        Assert.Equal([FoodSuggestion.Legumes, FoodSuggestion.Eggs, FoodSuggestion.Dairy], feedback.Suggestions);
    }

    [Fact]
    public void One_low_protein_day_is_not_flagged() =>
        Assert.Empty(Analyse(new UserProfile(), Meal(0, "plain-pasta"), Meal(1, "salmon")));

    [Fact]
    public void A_day_with_free_text_may_have_protein_so_it_is_not_counted() =>
        Assert.Empty(Analyse(new UserProfile(), Meal(0, "plain-pasta"), Note(0, "chicken salad"), Meal(1, "plain-pasta"), Meal(2, "salmon")));

    [Fact]
    public void Meals_marked_as_fast_food_three_times_are_flagged()
    {
        var week = Analyse(new UserProfile(), FastFood(0, "takeaway pizza"), FastFood(1, "kebab"), FastFood(2, "burger"), Meal(3, "salmon"));

        var feedback = Single(week, WeeklyFeedbackKind.FastFood);
        Assert.Equal(3, feedback.Count);
        Assert.Empty(feedback.Suggestions);
    }

    [Fact]
    public void Fast_food_twice_is_not_flagged() =>
        Assert.Empty(Analyse(new UserProfile(), FastFood(0, "pizza"), FastFood(1, "pizza"), Meal(2, "salmon")));

    [Fact]
    public void A_week_of_fast_food_free_text_gets_only_the_fast_food_feedback()
    {
        var week = Analyse(new UserProfile(), FastFood(0, "pizza"), FastFood(1, "burger"), FastFood(2, "kebab"), Note(3, "soup"));

        Assert.Equal([WeeklyFeedbackKind.FastFood], week.Select(f => f.Kind));
    }

    [Fact]
    public void A_recipe_meal_marked_as_fast_food_counts_too()
    {
        var week = Analyse(new UserProfile(), Meal(0, "salmon") with { FastFood = true }, FastFood(1, "pizza"), FastFood(2, "pizza"));

        Assert.Equal(3, Single(week, WeeklyFeedbackKind.FastFood).Count);
    }

    [Fact]
    public void Red_or_processed_meat_more_than_three_times_suggests_swapping_the_extra_for_legumes()
    {
        var week = Analyse(new UserProfile(),
            Meal(0, "steak"), Meal(1, "steak"), Meal(2, "sausages"), Meal(3, "sausages"), Meal(4, "steak"), Meal(5, "salmon"));

        var feedback = Single(week, WeeklyFeedbackKind.RedMeat);
        Assert.Equal((5, 2), (feedback.Count, feedback.Swap));
        Assert.Equal([FoodSuggestion.Legumes], feedback.Suggestions);
    }

    [Fact]
    public void Red_meat_three_times_is_not_flagged() =>
        Assert.Empty(Analyse(new UserProfile(), Meal(0, "steak"), Meal(1, "sausages"), Meal(2, "steak"), Meal(3, "salmon")));

    [Fact]
    public void A_vegan_gets_only_plant_suggestions()
    {
        var week = Analyse(new UserProfile { Diet = DietType.Vegan }, Meal(0, "plain-pasta"), Meal(1, "plain-pasta"));

        Assert.Equal([FoodSuggestion.Walnuts, FoodSuggestion.Flaxseed, FoodSuggestion.ChiaSeeds], Single(week, WeeklyFeedbackKind.NoOmega3).Suggestions);
        Assert.Equal([FoodSuggestion.Legumes], Single(week, WeeklyFeedbackKind.LowProteinDays).Suggestions);
    }

    [Fact]
    public void A_vegetarian_is_not_told_to_eat_fish()
    {
        var week = Analyse(new UserProfile { Diet = DietType.Vegetarian }, Meal(0, "plain-pasta"), Meal(1, "plain-pasta"));

        Assert.DoesNotContain(FoodSuggestion.OilyFish, Single(week, WeeklyFeedbackKind.NoOmega3).Suggestions);
        Assert.Equal([FoodSuggestion.Legumes, FoodSuggestion.Eggs, FoodSuggestion.Dairy], Single(week, WeeklyFeedbackKind.LowProteinDays).Suggestions);
    }

    [Fact]
    public void Suggestions_leave_out_foods_with_the_users_allergens()
    {
        var allergic = new UserProfile { Allergens = [Allergen.Fish, Allergen.TreeNuts, Allergen.Milk] };

        var week = Analyse(allergic, Meal(0, "plain-pasta"), Meal(1, "plain-pasta"));

        Assert.Equal([FoodSuggestion.Flaxseed, FoodSuggestion.ChiaSeeds], Single(week, WeeklyFeedbackKind.NoOmega3).Suggestions);
        Assert.Equal([FoodSuggestion.Legumes, FoodSuggestion.Eggs], Single(week, WeeklyFeedbackKind.LowProteinDays).Suggestions);
    }

    [Theory]
    [InlineData(Allergen.Soy)]
    [InlineData(Allergen.Peanuts)]
    [InlineData(Allergen.Lupin)]
    public void A_legume_allergy_leaves_out_beans_and_lentils_but_keeps_the_feedback(Allergen legume)
    {
        var allergic = new UserProfile { Allergens = [legume] };

        var week = Analyse(allergic,
            Meal(0, "plain-pasta"), Meal(1, "plain-pasta"), Meal(2, "steak"), Meal(3, "steak"), Meal(4, "steak"), Meal(5, "steak"));

        Assert.Equal([FoodSuggestion.Eggs, FoodSuggestion.Dairy], Single(week, WeeklyFeedbackKind.LowProteinDays).Suggestions);
        var redMeat = Single(week, WeeklyFeedbackKind.RedMeat);
        Assert.Equal((4, 1), (redMeat.Count, redMeat.Swap));
        Assert.Empty(redMeat.Suggestions);
    }

    [Fact]
    public void A_vegan_with_a_soy_allergy_still_hears_about_low_protein_days()
    {
        var week = Analyse(new UserProfile { Diet = DietType.Vegan, Allergens = [Allergen.Soy] }, Meal(0, "plain-pasta"), Meal(1, "plain-pasta"));

        var feedback = Single(week, WeeklyFeedbackKind.LowProteinDays);
        Assert.Equal(2, feedback.Count);
        Assert.Empty(feedback.Suggestions);
    }

    [Fact]
    public void A_recipe_no_longer_in_the_catalogue_counts_like_free_text() =>
        Assert.Empty(Analyse(new UserProfile(), Meal(0, "retired-recipe"), Meal(1, "retired-recipe")));

    private static Recipe Dish(string key, ProteinSource protein, bool omega3 = false) =>
        Rec(key) with { Nutrition = new NutritionTags(protein, omega3, VegetablePortions: 1) };

    private static MealChoice Meal(int day, string recipeKey, MealSlot slot = MealSlot.Dinner) =>
        new(Monday.AddDays(day), slot, recipeKey, null);

    private static MealChoice Note(int day, string text) => new(Monday.AddDays(day), MealSlot.Lunch, null, text);

    private static MealChoice FastFood(int day, string text) => Note(day, text) with { FastFood = true };

    private static IReadOnlyList<WeeklyFeedback> Analyse(UserProfile profile, params MealChoice[] meals) =>
        WeeklyFeedbackRules.Analyse(meals, profile, Dishes);

    private static WeeklyFeedback Single(IReadOnlyList<WeeklyFeedback> week, WeeklyFeedbackKind kind) =>
        Assert.Single(week, f => f.Kind == kind);
}
