using System.Text.Json.Serialization;

namespace EatUp.Api.Domain;

/// <summary>A row that belongs to one account; the database only ever shows it to that account.</summary>
public interface IOwnedByUser
{
    string UserId { get; set; }
}

public class FoodItem : IOwnedByUser
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public required string Name { get; set; }
    /// <summary>Key into the ingredient catalogue, when the item matches a known ingredient.</summary>
    public string? IngredientKey { get; set; }
    public double Quantity { get; set; } = 1;
    public string Unit { get; set; } = "pcs";
    public StorageLocation Location { get; set; }
    public DateOnly ExpiryDate { get; set; }
    public ExpiryKind ExpiryKind { get; set; }
    /// <summary>The date came from typical shelf life, not from the package.</summary>
    public bool ExpiryEstimated { get; set; }
    public DateOnly? OpenedDate { get; set; }
    public ItemStatus Status { get; set; } = ItemStatus.Active;
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? StatusChangedAt { get; set; }
}

/// <summary>Each account has exactly one profile.</summary>
public class UserProfile : IOwnedByUser
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public DietType Diet { get; set; } = DietType.Omnivore;
    public List<Allergen> Allergens { get; set; } = [];
    public TimeOnly NotificationTime { get; set; } = new(9, 0);
    /// <summary>IANA time zone id reported by the browser.</summary>
    public string TimeZone { get; set; } = "UTC";
    public bool NotificationsEnabled { get; set; } = true;
    /// <summary>Null until the app first reports the browser language.</summary>
    public Language? Language { get; set; }
    public Language LanguageOrDefault => Language ?? Domain.Language.English;
    /// <summary>Local date (in <see cref="TimeZone"/>) of the last daily notification.</summary>
    public DateOnly? LastNotifiedOn { get; set; }
}

public class ShoppingItem : IOwnedByUser
{
    public int Id { get; set; }
    [JsonIgnore]
    public string UserId { get; set; } = "";
    public required string Name { get; set; }
    public bool Done { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public class PushSubscriptionRecord : IOwnedByUser
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public required string Endpoint { get; set; }
    public required string P256dh { get; set; }
    public required string Auth { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

/// <summary>A snapshot of one use or discard; it outlives the item, so waste history survives deletes and demo resets.</summary>
public class ConsumeEvent : IOwnedByUser
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public int? FoodItemId { get; set; }
    public required string ItemName { get; set; }
    public string? IngredientKey { get; set; }
    public double Amount { get; set; }
    public required string Unit { get; set; }
    public ConsumeOutcome Outcome { get; set; }
    public DateTimeOffset ConsumedAt { get; set; }
}

/// <summary>One week of planned meals. <see cref="WeekStart"/> is a Monday in the user's time zone.</summary>
public class MealPlan : IOwnedByUser
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public DateOnly WeekStart { get; set; }
    public List<PlannedMeal> Meals { get; set; } = [];
}

/// <summary>Exactly one of <see cref="RecipeKey"/> and <see cref="FreeText"/> is set.</summary>
public class PlannedMeal
{
    public int Id { get; set; }
    public int MealPlanId { get; set; }
    public DateOnly Date { get; set; }
    public MealSlot Slot { get; set; }
    public string? RecipeKey { get; set; }
    public string? FreeText { get; set; }
    /// <summary>The user marked the meal as fast food, such as a takeaway or a ready meal.</summary>
    public bool FastFood { get; set; }
}
