using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using EatUp.Api;
using EatUp.Api.Accounts;
using EatUp.Api.Domain;
using EatUp.Api.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;

namespace EatUp.Tests;

public class AccountApiTests : IClassFixture<ApiTests.Factory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };
    private const string Password = "correct horse battery";
    private readonly ApiTests.Factory _factory;

    public AccountApiTests(ApiTests.Factory factory) => _factory = factory;

    [Fact]
    public async Task Register_log_out_and_log_back_in()
    {
        var email = NewEmail();
        var client = await _factory.CreateNewAccountClientAsync(email);
        Assert.Equal(email, (await client.GetFromJsonAsync<AccountDto>("/api/auth/me", Json))!.Email);

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/items")).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await LogInAsync(client, email, Password)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/items")).StatusCode);
    }

    [Fact]
    public async Task A_new_account_starts_with_an_empty_kitchen_and_its_own_profile()
    {
        var client = await _factory.CreateNewAccountClientAsync();

        Assert.Empty((await client.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!);
        Assert.Equal(DietType.Omnivore, (await client.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!.Diet);
    }

    [Fact]
    public async Task The_cookie_is_http_only_and_same_site_strict()
    {
        var client = ClientWithHeader();

        var response = await client.PostAsJsonAsync("/api/auth/register", new CredentialsInput(NewEmail(), Password), Json);

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith(AccountSetup.CookieName + "="));
        Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Without_signing_in_only_health_auth_and_the_push_key_answer()
    {
        var client = ClientWithHeader();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/health")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/auth/config")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/push/vapid-public-key")).StatusCode);
        foreach (var path in new[] { "/api/items", "/api/profile", "/api/shopping", "/api/stats/waste", "/api/suggestions", "/api/meal-plans/current" })
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/items",
            new ItemInput("Milk", null, 1, "l", StorageLocation.Fridge, new DateOnly(2026, 12, 10), null), Json)).StatusCode);
    }

    [Fact]
    public async Task A_wrong_password_is_refused_and_repeated_tries_lock_the_account()
    {
        var email = NewEmail();
        await _factory.CreateNewAccountClientAsync(email);
        var client = ClientWithHeader();

        for (var attempt = 0; attempt < 5; attempt++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await LogInAsync(client, email, "wrong password")).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await LogInAsync(client, email, Password)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/items")).StatusCode);
    }

    [Theory]
    [InlineData("not-an-email", Password, "email")]
    [InlineData("", Password, "email")]
    [InlineData("short@example.com", "short", "password")]
    public async Task Registering_with_bad_details_says_which_field_is_wrong(string email, string password, string field)
    {
        var response = await ClientWithHeader().PostAsJsonAsync("/api/auth/register", new CredentialsInput(email, password), Json);

        await AssertValidationErrorAsync(response, field);
    }

    [Fact]
    public async Task An_email_can_only_be_registered_once()
    {
        var email = NewEmail();
        await _factory.CreateNewAccountClientAsync(email);

        var again = await ClientWithHeader().PostAsJsonAsync("/api/auth/register", new CredentialsInput(email.ToUpperInvariant(), Password), Json);

        await AssertValidationErrorAsync(again, "email");
    }

    [Fact]
    public async Task Users_cannot_see_or_change_each_others_items()
    {
        var owner = await _factory.CreateNewAccountClientAsync();
        var other = await _factory.CreateNewAccountClientAsync();
        var milk = (await (await owner.PostAsJsonAsync("/api/items",
            new ItemInput("Milk", null, 1, "l", StorageLocation.Fridge, new DateOnly(2026, 12, 10), null), Json)).Content.ReadFromJsonAsync<ItemDto>(Json))!;

        Assert.DoesNotContain((await other.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Id == milk.Id);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/items/{milk.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync($"/api/items/{milk.Id}",
            new ItemInput("Stolen", null, 1, "l", StorageLocation.Fridge, new DateOnly(2026, 12, 10), null), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync($"/api/items/{milk.Id}/consume",
            new ConsumeInput(ConsumeOutcome.Used, null), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/items/{milk.Id}")).StatusCode);
        Assert.Empty((await other.GetFromJsonAsync<List<SuggestionDto>>("/api/suggestions", Json))!);

        var stillThere = (await owner.GetFromJsonAsync<ItemDto>($"/api/items/{milk.Id}", Json))!;
        Assert.Equal(("Milk", ItemStatus.Active), (stillThere.Name, stillThere.Status));
    }

    [Fact]
    public async Task Users_cannot_see_each_others_profile_history_shopping_or_meal_plans()
    {
        var owner = await _factory.CreateNewAccountClientAsync();
        var other = await _factory.CreateNewAccountClientAsync();
        await owner.PatchAsJsonAsync("/api/profile", new ProfileUpdate(Diet: DietType.Vegan), Json);
        var milk = (await (await owner.PostAsJsonAsync("/api/items",
            new ItemInput("Milk", null, 1, "l", StorageLocation.Fridge, new DateOnly(2026, 12, 10), null), Json)).Content.ReadFromJsonAsync<ItemDto>(Json))!;
        await owner.PostAsJsonAsync($"/api/items/{milk.Id}/consume", new ConsumeInput(ConsumeOutcome.Used, null), Json);
        var bread = (await (await owner.PostAsJsonAsync("/api/shopping", new ShoppingInput("Bread"), Json)).Content.ReadFromJsonAsync<ShoppingItem>(Json))!;
        var week = (await owner.GetFromJsonAsync<MealPlanDto>("/api/meal-plans/current", Json))!.WeekStart;
        var meal = await owner.PostAsJsonAsync($"/api/meal-plans/{week:yyyy-MM-dd}/meals", new PlannedMealInput(week, MealSlot.Dinner, null, "Tacos"), Json);
        Assert.Equal(HttpStatusCode.Created, meal.StatusCode);
        var mealId = (await meal.Content.ReadFromJsonAsync<PlannedMealDto>(Json))!.Id;

        Assert.Equal(DietType.Omnivore, (await other.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!.Diet);
        Assert.False((await other.GetFromJsonAsync<WasteSummary>("/api/stats/waste", Json))!.HasHistory);
        Assert.Empty((await other.GetFromJsonAsync<List<ShoppingItem>>("/api/shopping", Json))!);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/shopping/{bread.Id}")).StatusCode);
        Assert.Empty((await other.GetFromJsonAsync<MealPlanDto>($"/api/meal-plans/{week:yyyy-MM-dd}", Json))!.Meals);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/meal-plans/{week:yyyy-MM-dd}/meals/{mealId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/meal-plans/{week:yyyy-MM-dd}/meals/{mealId}")).StatusCode);

        var otherMeal = await other.PostAsJsonAsync($"/api/meal-plans/{week:yyyy-MM-dd}/meals", new PlannedMealInput(week, MealSlot.Lunch, null, "Soup"), Json);
        Assert.Equal(HttpStatusCode.Created, otherMeal.StatusCode);
        Assert.Equal(["Tacos"], (await owner.GetFromJsonAsync<MealPlanDto>($"/api/meal-plans/{week:yyyy-MM-dd}", Json))!.Meals.Select(m => m.FreeText));
        Assert.True((await owner.GetFromJsonAsync<WasteSummary>("/api/stats/waste", Json))!.HasHistory);
    }

    [Fact]
    public async Task Reminders_go_only_to_the_devices_of_their_own_account()
    {
        var push = new RecordingPushSender();
        var app = _factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IPushSender>(push)));
        var owner = await app.CreateNewAccountClientAsync();
        var other = await app.CreateNewAccountClientAsync();
        await Subscribe(owner, "https://push.example/owner");
        await Subscribe(other, "https://push.example/other");

        await owner.PostAsync("/api/dev/push/test", null);

        Assert.Equal(["https://push.example/owner"], push.Endpoints);
    }

    [Fact]
    public async Task A_device_that_switches_accounts_gets_only_the_new_accounts_reminders()
    {
        var push = new RecordingPushSender();
        var app = _factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IPushSender>(push)));
        var first = await app.CreateNewAccountClientAsync();
        var second = await app.CreateNewAccountClientAsync();
        const string device = "https://push.example/shared-phone";
        await Subscribe(first, device);

        await Subscribe(second, device);
        await first.PostAsync("/api/dev/push/test", null);
        await second.PostAsync("/api/dev/push/test", null);

        Assert.Equal([device], push.Endpoints);
    }

    [Fact]
    public async Task Knowing_another_accounts_device_address_is_not_enough_to_take_the_device()
    {
        var push = new RecordingPushSender();
        var app = _factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IPushSender>(push)));
        var owner = await app.CreateNewAccountClientAsync();
        var stranger = await app.CreateNewAccountClientAsync();
        const string device = "https://push.example/owners-phone";
        await Subscribe(owner, device);

        var takeover = await stranger.PostAsJsonAsync("/api/push/subscriptions",
            new PushSubscriptionInput(device, new PushKeys("stranger-p256dh", "stranger-auth")), Json);
        await owner.PostAsync("/api/dev/push/test", null);

        Assert.Equal(HttpStatusCode.Conflict, takeover.StatusCode);
        Assert.Equal([device], push.Endpoints);
    }

    [Fact]
    public async Task With_sign_ups_off_nobody_can_register()
    {
        var app = _factory.WithWebHostBuilder(b => b.UseSetting("Accounts:AllowSignUps", "false"));
        var client = app.CreateClient();
        client.DefaultRequestHeaders.Add(Endpoints.ClientHeader, "1");

        var response = await client.PostAsJsonAsync("/api/auth/register", new CredentialsInput(NewEmail(), Password), Json);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.False((await client.GetFromJsonAsync<AuthConfigDto>("/api/auth/config", Json))!.SignUpsEnabled);
    }

    [Fact]
    public async Task With_sign_ups_off_the_demo_login_still_works()
    {
        var app = _factory.WithWebHostBuilder(b => b.UseSetting("Accounts:AllowSignUps", "false").UseSetting("Accounts:Demo:Password", "eatup-demo"));
        var client = app.CreateClient();
        client.DefaultRequestHeaders.Add(Endpoints.ClientHeader, "1");

        Assert.Equal(HttpStatusCode.NoContent, (await LogInAsync(client, TestAccounts.DemoEmail, "eatup-demo")).StatusCode);
        Assert.Contains((await client.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Name == "Baby spinach");
    }

    [Fact]
    public async Task Without_a_Google_client_id_Google_sign_in_is_off()
    {
        var client = ClientWithHeader();

        Assert.Null((await client.GetFromJsonAsync<AuthConfigDto>("/api/auth/config", Json))!.GoogleClientId);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);
    }

    [Fact]
    public async Task Google_sign_in_creates_an_account_once_and_signs_in_to_it_again()
    {
        var google = new GoogleIdentity("google-" + Guid.NewGuid().ToString("N"), NewEmail(), EmailVerified: true);
        var app = WithGoogle(google);
        var first = ClientWithHeader(app);
        Assert.Equal("client-id", (await first.GetFromJsonAsync<AuthConfigDto>("/api/auth/config", Json))!.GoogleClientId);

        Assert.Equal(HttpStatusCode.NoContent, (await first.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);
        await first.PostAsJsonAsync("/api/items", new ItemInput("Milk", null, 1, "l", StorageLocation.Fridge, new DateOnly(2026, 12, 10), null), Json);
        var again = ClientWithHeader(app);
        Assert.Equal(HttpStatusCode.NoContent, (await again.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);

        Assert.Equal(google.Email, (await again.GetFromJsonAsync<AccountDto>("/api/auth/me", Json))!.Email);
        Assert.Single((await again.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!);
    }

    [Fact]
    public async Task Google_never_opens_an_account_made_with_a_typed_email_nobody_proved()
    {
        var email = NewEmail();
        await _factory.CreateNewAccountClientAsync(email); // could be someone else typing the Google user's address
        var client = ClientWithHeader(WithGoogle(new GoogleIdentity("google-" + Guid.NewGuid().ToString("N"), email, EmailVerified: true)));

        var response = await client.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/items")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await LogInAsync(ClientWithHeader(), email, Password)).StatusCode);
        using var scope = _factory.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        Assert.Empty(await users.GetLoginsAsync((await users.FindByEmailAsync(email))!));
    }

    [Fact]
    public async Task Google_opens_an_account_whose_email_is_confirmed()
    {
        var client = ClientWithHeader(WithGoogle(new GoogleIdentity("google-" + Guid.NewGuid().ToString("N"), TestAccounts.DemoEmail, EmailVerified: true)));

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);

        Assert.Equal(TestAccounts.DemoEmail, (await client.GetFromJsonAsync<AccountDto>("/api/auth/me", Json))!.Email);
    }

    [Fact]
    public async Task Google_sign_in_is_refused_for_a_bad_token_or_an_unverified_email()
    {
        var unverified = ClientWithHeader(WithGoogle(new GoogleIdentity("google-unverified", NewEmail(), EmailVerified: false)));
        var invalid = ClientWithHeader(WithGoogle(null));

        Assert.Equal(HttpStatusCode.Unauthorized, (await unverified.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await invalid.PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await invalid.GetAsync("/api/items")).StatusCode);
    }

    [Fact]
    public async Task With_sign_ups_off_Google_cannot_create_an_account()
    {
        var app = WithGoogle(new GoogleIdentity("google-" + Guid.NewGuid().ToString("N"), NewEmail(), EmailVerified: true))
            .WithWebHostBuilder(b => b.UseSetting("Accounts:AllowSignUps", "false"));

        var response = await ClientWithHeader(app).PostAsJsonAsync("/api/auth/google", new GoogleSignInInput("token"), Json);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Signing_in_as_the_demo_without_a_password_is_off_unless_configured()
    {
        var app = _factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:AutoSignIn", "false").UseSetting("Accounts:Demo:Password", "eatup-demo"));
        var client = ClientWithHeader(app);

        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync("/api/auth/demo", null)).StatusCode);
        Assert.False((await client.GetFromJsonAsync<AuthConfigDto>("/api/auth/config", Json))!.DemoAutoSignIn);
    }

    [Fact]
    public async Task Outside_development_the_demo_never_signs_in_without_a_password()
    {
        var app = _factory.WithWebHostBuilder(b => b.UseEnvironment("Production")
            .UseSetting("Accounts:Demo:Email", "demo@eatup.local").UseSetting("Accounts:Demo:Password", "eatup-demo")
            .UseSetting("Accounts:Demo:AutoSignIn", "true"));
        var client = ClientWithHeader(app);

        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync("/api/auth/demo", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await LogInAsync(client, "demo@eatup.local", "eatup-demo")).StatusCode);
    }

    [Fact]
    public async Task The_demo_account_keeps_the_password_the_host_configures()
    {
        using var factory = new ApiTests.Factory();
        ClientWithHeader(factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Password", "the first demo secret")));

        var app = factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Password", "a new demo secret"));
        var client = ClientWithHeader(app);

        Assert.Equal(HttpStatusCode.NoContent, (await LogInAsync(client, TestAccounts.DemoEmail, "a new demo secret")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await LogInAsync(client, TestAccounts.DemoEmail, "the first demo secret")).StatusCode);
    }

    [Fact]
    public async Task A_demo_password_too_short_to_use_stops_the_start_and_keeps_the_old_one()
    {
        using var factory = new ApiTests.Factory();
        var first = factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Password", "the first demo secret"));
        first.CreateClient();

        Assert.ThrowsAny<Exception>(() => factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Password", "short")).CreateClient());

        using var scope = first.Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        Assert.True(await users.CheckPasswordAsync((await users.FindByEmailAsync(TestAccounts.DemoEmail))!, "the first demo secret"));
    }

    [Fact]
    public void A_host_with_sign_ups_off_and_no_login_to_use_does_not_start()
    {
        using var factory = new ApiTests.Factory();

        var error = Assert.ThrowsAny<Exception>(() => factory.WithWebHostBuilder(b => b
            .UseSetting("Accounts:AllowSignUps", "false").UseSetting("Accounts:Demo:Email", "")).CreateClient());

        Assert.Contains("Sign-ups are off", error.ToString());
    }

    [Fact]
    public void A_host_with_only_half_the_demo_login_does_not_start()
    {
        using var factory = new ApiTests.Factory();

        var error = Assert.ThrowsAny<Exception>(() => factory.WithWebHostBuilder(b => b.UseEnvironment("Production")
            .UseSetting("Accounts:Demo:Email", "demo@eatup.local").UseSetting("Accounts:Demo:Password", "")).CreateClient());

        Assert.Contains("Accounts:Demo:Password", error.ToString());
    }

    [Fact]
    public async Task Data_from_before_accounts_moves_to_the_demo_account()
    {
        using var factory = new ApiTests.Factory();
        await InsertPreAccountDataAsync(factory.DbPath);

        var client = factory.CreateDemoClient();

        Assert.Contains((await client.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Name == "Old kimchi");
        Assert.Equal(DietType.Vegan, (await client.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!.Diet);
        Assert.Contains((await client.GetFromJsonAsync<List<ShoppingItem>>("/api/shopping", Json))!, s => s.Name == "Old bread");
        Assert.DoesNotContain((await client.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Name == "Baby spinach");
    }

    [Fact]
    public async Task Data_from_before_accounts_never_goes_to_a_new_account_and_waits_for_the_demo_account()
    {
        using var factory = new ApiTests.Factory();
        await InsertPreAccountDataAsync(factory.DbPath);
        var withoutDemo = factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", ""));

        var first = await withoutDemo.CreateNewAccountClientAsync();
        var second = await withoutDemo.CreateNewAccountClientAsync();

        Assert.Empty((await first.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!);
        Assert.Equal(DietType.Omnivore, (await first.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!.Diet);
        Assert.Empty((await second.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!);
        Assert.Contains((await factory.CreateDemoClient().GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Name == "Old kimchi");
    }

    [Fact]
    public async Task Old_profile_settings_replace_the_defaults_of_an_account_that_becomes_the_demo()
    {
        using var factory = new ApiTests.Factory();
        var email = NewEmail();
        var before = factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", ""));
        var account = await before.CreateNewAccountClientAsync(email);
        await account.PatchAsJsonAsync("/api/profile", new ProfileUpdate(Language: Language.Finnish), Json);
        await InsertOwnerlessProfileAsync(factory.DbPath);

        var asDemo = factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", email).UseSetting("Accounts:Demo:Password", Password));
        var client = ClientWithHeader(asDemo);
        await LogInAsync(client, email, Password);

        var profile = (await client.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!;
        Assert.Equal((DietType.Vegan, "Europe/Oslo", Language.Finnish), (profile.Diet, profile.TimeZone, profile.Language));
        await using var db = DatabaseSetupTests.OpenDb(factory.DbPath);
        Assert.False(await db.Profiles.IgnoreQueryFilters().AnyAsync(p => p.UserId == ""));
        Assert.Null((await db.Profiles.IgnoreQueryFilters().SingleAsync(p => p.Diet == DietType.Vegan)).LastNotifiedOn);
    }

    [Fact]
    public async Task An_account_that_never_had_food_gets_demo_food_when_it_becomes_the_demo_and_keeps_its_time_zone()
    {
        using var factory = new ApiTests.Factory();
        var email = NewEmail();
        var account = await factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", "")).CreateNewAccountClientAsync(email);
        await account.PatchAsJsonAsync("/api/profile", new ProfileUpdate(TimeZone: "Asia/Tokyo"), Json);

        var client = ClientWithHeader(factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", email).UseSetting("Accounts:Demo:Password", Password)));
        await LogInAsync(client, email, Password);

        Assert.Contains((await client.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!, i => i.Name == "Baby spinach");
        Assert.Equal("Asia/Tokyo", (await client.GetFromJsonAsync<ProfileDto>("/api/profile", Json))!.TimeZone);
    }

    [Fact]
    public async Task A_demo_kitchen_that_was_eaten_empty_is_not_filled_again_on_restart()
    {
        using var factory = new ApiTests.Factory();
        var demo = factory.CreateDemoClient();
        foreach (var item in (await demo.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!)
            await demo.PostAsJsonAsync($"/api/items/{item.Id}/consume", new ConsumeInput(ConsumeOutcome.Used, null), Json);

        var restarted = factory.WithWebHostBuilder(b => b.UseSetting("Push:CheckIntervalMinutes", "5")).CreateDemoClient();

        Assert.Empty((await restarted.GetFromJsonAsync<List<ItemDto>>("/api/items", Json))!);
    }

    [Fact]
    public async Task Logging_out_with_the_device_stops_its_reminders_in_the_same_request()
    {
        var push = new RecordingPushSender();
        var app = _factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IPushSender>(push)));
        var email = NewEmail();
        var client = await app.CreateNewAccountClientAsync(email);
        await Subscribe(client, "https://push.example/leaving-phone");

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/logout", new LogoutInput("https://push.example/leaving-phone"), Json)).StatusCode);
        await LogInAsync(client, email, Password);
        await client.PostAsync("/api/dev/push/test", null);

        Assert.Empty(push.Endpoints);
    }

    [Fact]
    public async Task Logging_out_without_a_device_still_works()
    {
        var client = await _factory.CreateNewAccountClientAsync();

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/auth/logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me")).StatusCode);
    }

    [Fact]
    public async Task Outside_development_the_cookie_is_always_secure()
    {
        var app = _factory.WithWebHostBuilder(b => b.UseEnvironment("Production")
            .UseSetting("Accounts:Demo:Email", TestAccounts.DemoEmail).UseSetting("Accounts:Demo:Password", "eatup-demo"));
        var client = ClientWithHeader(app);

        var response = await LogInAsync(client, TestAccounts.DemoEmail, "eatup-demo");

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"), c => c.StartsWith(AccountSetup.CookieName + "="));
        Assert.Contains("secure", cookie, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Old_meal_plans_for_weeks_the_demo_account_already_plans_do_not_stop_the_start()
    {
        using var factory = new ApiTests.Factory();
        var email = NewEmail();
        var account = await factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", "")).CreateNewAccountClientAsync(email);
        var week = (await account.GetFromJsonAsync<MealPlanDto>("/api/meal-plans/current", Json))!.WeekStart;
        await account.PostAsJsonAsync($"/api/meal-plans/{week:yyyy-MM-dd}/meals", new PlannedMealInput(week, MealSlot.Dinner, null, "Tacos"), Json);
        var oldWeek = new DateOnly(2026, 1, 5);
        await InsertOwnerlessMealPlansAsync(factory.DbPath, week, oldWeek);

        var client = ClientWithHeader(factory.WithWebHostBuilder(b => b.UseSetting("Accounts:Demo:Email", email).UseSetting("Accounts:Demo:Password", Password)));
        await LogInAsync(client, email, Password);

        var current = (await client.GetFromJsonAsync<MealPlanDto>($"/api/meal-plans/{week:yyyy-MM-dd}", Json))!;
        Assert.Contains(current.Meals, m => m.FreeText == "Tacos");
        await using var db = DatabaseSetupTests.OpenDb(factory.DbPath);
        Assert.Equal(email, (await db.Users.SingleAsync(u => u.Id == db.MealPlans.IgnoreQueryFilters().Single(p => p.WeekStart == oldWeek).UserId)).Email);
    }

    private static async Task InsertOwnerlessMealPlansAsync(string dbPath, params DateOnly[] weeks)
    {
        await using var db = DatabaseSetupTests.OpenDb(dbPath);
        foreach (var week in weeks)
            await db.Database.ExecuteSqlAsync($"INSERT INTO MealPlans (UserId, WeekStart) VALUES ('', {week})");
    }

    private static async Task InsertOwnerlessProfileAsync(string dbPath)
    {
        await using var db = DatabaseSetupTests.OpenDb(dbPath);
        await db.Database.ExecuteSqlRawAsync("""
            INSERT INTO Profiles (UserId, Diet, Allergens, NotificationTime, TimeZone, NotificationsEnabled, LastNotifiedOn)
                VALUES ('', 'Vegan', '', '08:00:00', 'Europe/Oslo', 1, '2026-12-01');
            """);
    }

    // The last schema before accounts, filled the way the single-user app left it.
    private static async Task InsertPreAccountDataAsync(string dbPath)
    {
        await using var db = DatabaseSetupTests.OpenDb(dbPath);
        await db.GetService<IMigrator>().MigrateAsync("20261130140646_AddPlannedMealFastFood");
        await db.Database.ExecuteSqlRawAsync("""
            INSERT INTO Profiles (Id, Diet, Allergens, NotificationTime, TimeZone, NotificationsEnabled) VALUES (1, 'Vegan', '', '09:00:00', 'UTC', 1);
            INSERT INTO Items (Name, Quantity, Unit, Location, ExpiryDate, ExpiryKind, ExpiryEstimated, Status, CreatedAt)
                VALUES ('Old kimchi', 1, 'pcs', 'Fridge', '2026-12-20', 'UseBy', 0, 'Active', '2026-11-01');
            INSERT INTO Shopping (Name, Done, CreatedAt) VALUES ('Old bread', 0, '2026-11-01');
            """);
    }

    private WebApplicationFactory<Program> WithGoogle(GoogleIdentity? identity) =>
        _factory.WithWebHostBuilder(b => b
            .UseSetting("Accounts:GoogleClientId", "client-id")
            .ConfigureTestServices(s => s.AddSingleton<IGoogleTokenValidator>(new FakeGoogle(identity))));

    private HttpClient ClientWithHeader(WebApplicationFactory<Program>? app = null)
    {
        var client = (app ?? _factory).CreateClient();
        client.DefaultRequestHeaders.Add(Endpoints.ClientHeader, "1");
        return client;
    }

    private static Task<HttpResponseMessage> LogInAsync(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/auth/login", new CredentialsInput(email, password), Json);

    private static async Task Subscribe(HttpClient client, string endpoint) =>
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/push/subscriptions",
            new PushSubscriptionInput(endpoint, new PushKeys("p256dh", "auth")), Json)).StatusCode);

    private static string NewEmail() => $"user-{Guid.NewGuid():N}@example.com";

    private static async Task AssertValidationErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var problem = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(problem.RootElement.GetProperty("errors").TryGetProperty(field, out _), $"Expected an error for '{field}'.");
    }

    private sealed class FakeGoogle(GoogleIdentity? identity) : IGoogleTokenValidator
    {
        public Task<GoogleIdentity?> ValidateAsync(string idToken, string clientId) => Task.FromResult(identity);
    }

    private sealed class RecordingPushSender : IPushSender
    {
        public List<string> Endpoints { get; } = [];

        public Task<PushResult> SendAsync(PushSubscriptionRecord subscription, object payload, CancellationToken ct = default)
        {
            lock (Endpoints) Endpoints.Add(subscription.Endpoint);
            return Task.FromResult(PushResult.Sent);
        }
    }
}
