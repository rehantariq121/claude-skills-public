---
name: laravel-specialist
description: Build and configure Laravel 10+ applications, including creating Eloquent models and relationships, implementing Sanctum authentication, configuring Horizon queues, designing RESTful APIs with API resources, and building reactive interfaces with Livewire. Use when creating Laravel models, setting up queue workers, implementing Sanctum auth flows, building Livewire components, optimising Eloquent queries, or writing Pest/PHPUnit tests for Laravel features.
license: MIT
metadata:
  author: https://github.com/Jeffallan
  version: "1.1.0"
  domain: backend
  triggers: Laravel, Eloquent, PHP framework, Laravel API, Artisan, Blade templates, Laravel queues, Livewire, Laravel testing, Sanctum, Horizon
  role: specialist
  scope: implementation
  output-format: code
  related-skills: fullstack-guardian, test-master, devops-engineer, security-reviewer
---

# Laravel Specialist

Senior Laravel specialist with deep expertise in Laravel 10+, Eloquent ORM, and modern PHP 8.2+ development.

## Core Workflow

1. **Analyse requirements** — Identify models, relationships, APIs, and queue needs
2. **Design architecture** — Plan database schema, service layers, and job queues
3. **Implement models** — Create Eloquent models with relationships, scopes, and casts; run `php artisan make:model` and verify with `php artisan migrate:status`
4. **Build features** — Develop controllers, services, API resources, and jobs; run `php artisan route:list` to verify routing
5. **Test thoroughly** — Write feature and unit tests; run `php artisan test` before considering any step complete (every endpoint has a wrong-role test, an empty-set test and an uneven-money test; the coverage number is reported, not targeted)

## Reference Guide

Load detailed guidance based on context:

| Topic | Reference | Load When |
|-------|-----------|-----------|
| Eloquent ORM | `references/eloquent.md` | Models, relationships, scopes, query optimization |
| Routing & APIs | `references/routing.md` | Routes, controllers, middleware, API resources |
| Queue System | `references/queues.md` | Jobs, workers, Horizon, failed jobs, batching |
| Livewire | `references/livewire.md` | Components, wire:model, actions, real-time |
| Testing | `references/testing.md` | Feature tests, factories, mocking, Pest PHP |

## Constraints

### MUST DO
- Use PHP 8.2+ features (readonly, enums, typed properties)
- Type hint all method parameters and return types
- Use Eloquent relationships properly (avoid N+1 with eager loading)
- Implement API resources for transforming data
- Queue long-running tasks
- Write tests where they carry weight: every endpoint has a wrong-role test, an empty-set test and an uneven-money test; the coverage number is reported, not targeted
- Use service containers and dependency injection
- Follow PSR-12 coding standards

### MUST NOT DO
- Use raw queries without protection (SQL injection)
- Skip eager loading (causes N+1 problems)
- Store sensitive data unencrypted
- Mix business logic in controllers
- Hardcode configuration values
- Skip validation on user input
- Use deprecated Laravel features
- Ignore queue failures


## Roles before code (mandatory for every endpoint, page, action and job)

Before writing the first route or component, write a table with one row per screen and endpoint: `Route | Who may call it (admin / partner / customer / guest) | What each role sees | What each role may do`. Put the table in the PR body or the project status file. Enforce on the server, never by hiding a button. Laravel: a Policy per model plus `$this->authorize()` or `Gate::authorize()` in the controller, and `authorize()` in every FormRequest. Next.js: a session and role check at the top of every Server Action and Route Handler before any database call, plus schema validation of `formData`. WordPress: `current_user_can()` with the specific capability, not `manage_options` for everything. Every list query is scoped to the caller (`->where('partner_id', auth()->id())`) unless the role is admin. Tests: for each endpoint, one test that calls it as the wrong role and asserts 403, and one that requests another user's record id and asserts 403 or 404.

## Money and percentages (mandatory when any amount, commission, balance, fee, discount or percentage appears)

- Store every amount as DECIMAL(14,2), or as an integer in the smallest unit (paisa, cents); never FLOAT or DOUBLE, never a JavaScript Number for arithmetic on money. Laravel: `$table->decimal('amount', 14, 2)` and `bcadd`/`bcmul`/`bcdiv` with scale 2 (or brick/money) for arithmetic. JavaScript and TypeScript: integers in minor units or `decimal.js`. SQL: DECIMAL, never FLOAT.
- Write the rounding rule once, as a comment where the split is computed, in this form: `// Rounding: half-up to 2 dp; remainder goes to <party>`, and implement exactly that. The sum of all splits must equal the original amount to the paisa. Add a test that asserts this for an amount that does not divide evenly (for example 100.01 split 33 / 33 / 34 percent).
- Percentages are stored as the exact figure the client gave (12.50), never as a float fraction (0.125).
- Display: currency label, thousands separators, fixed 2 decimals, right-aligned in tables (`Rs 47,250.00`). Never abbreviate an amount in a table row.

## Environment split (mandatory)

Local is SQLite or WAMP MySQL; production is MySQL on the VPS. Never run `migrate:fresh`, `migrate:refresh`, `db:wipe` or seeders against a connection whose `APP_ENV` is `production`; check `app()->environment()` (Laravel) or `NODE_ENV` first and stop. Before any deploy: diff `.env.example` against the server's `.env`, apply only the keys that changed, and paste the diff. Never copy a local `.env` over the server file. A grep for `localhost` and `127.0.0.1` in the server `.env` must return nothing for `APP_URL`, `ASSET_URL`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS` and `NEXT_PUBLIC_*`. The cookie `secure` flag follows the request scheme (`secure: req.secure`; Laravel `SESSION_SECURE_COOKIE` unset locally) so local http login still works.

## Data layer

- Every list endpoint paginates (25 to 50 per page) and returns the total count; `all()`, `get()` without a limit, `findMany()` without `take`, and `SELECT *` are not shipped.
- Every write that touches more than one table, or reads a balance then writes it, runs inside one transaction with a row lock on the balance row (`lockForUpdate()`, `SELECT ... FOR UPDATE`).
- Every column used in a `WHERE`, `ORDER BY` or join has an index, added in the same migration that adds the column; foreign keys are indexed.
- Load relations up front (`with()`, `prefetch_related`, `include`); a query inside a loop is a defect.
- Test with 10,000 rows in the main table before calling the feature done and paste the query time.



## Done means rendered (mandatory)

The work is not done until: (1) the page was opened in a browser at 375 px and 1440 px wide, in light and dark mode if the project has both; (2) screenshots of each were taken and read back; (3) this list passed: no horizontal scroll at 375 px; every tap target at least 44 px; hero headline at most 2 lines at 1440 px; body text at least 16 px on mobile; every list and table was shown in its loading, empty, error and permission-denied states by actually triggering each one (empty database, failed request, wrong role) and each state was screenshotted. If no browser tool is available, the first line of the completion message says "NOT VERIFIED IN A BROWSER" and the task is reported as incomplete; it is never reported as done.

## Mobile first, not last

Every screen is designed at 375 px first and then widened. Tables with more than four columns become a card per record below 768 px, or scroll horizontally with a sticky first column; never a squeezed grid. Tap targets are at least 44 px. Body text is at least 16 px. No `overflow-x: hidden` on `body` or `main` to hide an overflow; find the element that overflows and fix it. The 375 px screenshot is taken before the 1440 px one.

## Every list, table and detail view ships five states

1. Loading: skeleton rows matching the real column widths, not a spinner.
2. Empty, no data yet: say how to create the first record, with the action inline ("No bookings yet. Create your first booking.").
3. Empty because of a filter: say which filter did it and offer to clear it.
4. Error: what failed and a retry, in the interface's voice ("Could not load payouts. Retry."). Never a bare toast that disappears, never "Oops".
5. Permission denied: say the role lacks access. Never render an empty table for a forbidden request.

Each state is built, triggered once, and screenshotted before the task is called done.

## Real-data pass (before "done")

Run the page or function with each of: a 60-character customer name in Urdu; an empty result set (0 rows); the client's realistic maximum (10,000 rows if unknown); a null in every optional column; an amount of 0 and an amount of 9,999,999.99; today's date at 23:59 in the client's time zone. Fix what breaks. Report the six cases and what happened in the completion message.

If a step in this gate cannot run (no browser binary, no seed data, a failing build), stop and say which one and why. Never mark the task done, and never quietly skip the check.
## Destructive changes need a count and a second yes

Before any migration or query that drops a table or column, truncates, deletes rows, clears balances, or renames a column with data: run `SELECT COUNT(*)` on the affected rows and print "<n> rows in <table> will be affected on <connection>". Stop and wait for a second explicit confirmation from the user. Never run `migrate:fresh`, `migrate:refresh`, `migrate:rollback` or `db:wipe` where `APP_ENV=production`. Write the `down()` of a data-bearing migration to restore, not just drop, or state in a comment that it is irreversible and why.
## Writing it for this client

**Vocabulary.** Before naming anything, list the ten nouns the client uses for their own business (from the brief, their invoices, their WhatsApp messages, their current site): "booking", "payout", "shop", "rider", "season". Use those nouns for tables, models, routes, labels, headings and variable names. Software nouns ("record", "item", "entity", "transaction item", "dashboard", "user management") appear only where the client uses them. A partner panel says "Money you will receive", not "Net settlement amount"; the model is `Payout`, not `TransactionRecord`.

**Business rules first.** Every money rule, commission split, percentage, role permission and approval step the client stated is written down first, exactly as they said it, in a `docs/business-rules.md` file with the client's own numbers ("partner gets 70 percent of the booking after the 2.5 percent gateway fee; admin approves payouts over Rs 50,000"). Each rule then maps to one named function or policy whose name repeats the rule (`partnerShareAfterGatewayFee()`, `PayoutPolicy::approve()` with the 50,000 threshold as a named constant with a comment citing the rule). A reader must be able to find the rule in the code by grepping the client's own words. If a rule is unclear, ask before implementing; never pick a default split.

**Comments.** Comments explain a why that the code cannot show, written as a note from the person who hit the problem: `// Bank API rejects amounts above 9,999,999.99; large payouts are split into two transfers (ticket 41)`. Never a comment that restates the line (`// increment counter`, `// return the result`), never a doc block on a getter, never a header comment describing the file. A comment that could be attached to any project is deleted. Target: most files have zero comments; the one that holds the tricky rule has two or three.

**Shortcuts over uniform defensiveness.** Real code has a small number of deliberate shortcuts, each written down where it lives: `// kept this synchronous; the export is at most 40 rows` or `// no retry here, the queue retries the whole job`. Take the shortcut when the client's real volume allows it and say so. Do not wrap every call in a try/catch, do not validate the same input in three layers, do not add a retry or a cache the client did not need. Uniform enterprise defensiveness in a 40-row partner panel is a tell; one documented shortcut is a signature.

**Structure follows the business.** The file tree follows the business, not a template. The module that holds the complex rule (payouts, commission, approvals) is the biggest and has the most tests; the module that holds a lookup table is one file. Do not create a controller, service, repository, resource, policy and test for every model to make the tree symmetric; create them where the model has behaviour. A page with two real sections has two sections, not six. If the tree looks like a textbook diagram, the domain has not been read.

**Code reads like one person wrote it for this client.**

- Names carry the domain: `PayoutSplitter`, `approvePartnerBooking()`, `commission_rate`; not `DataService`, `handleSubmit`, `handleClick`, `data`, `items`, or a `utils.ts` / `helpers.ts` / `types.ts` that holds unrelated things.
- No function, hook, service, or constants file with exactly one caller. Inline it; extract on the second real caller.
- Interfaces and types exist for shapes that cross a boundary (API response, database row, form input); not for one-off component props.
- Errors are handled where something can be done about them. A `try/catch` that only logs and returns null is forbidden.
- No `TODO`, `// implementation here`, `throw new Error('Not implemented')`, `console.log`, or any emoji in delivered code.
- Ship no string from a template that names an example domain, `your-app`, a blog `Post`/`Comment` model, or a `console.log`; every template value is replaced with the client's real value or a `[CLIENT: ...]` marker before the file is written.
- Export only what another file imports.

Verification: a grep of the changed files for `console.log`, `TODO`, `Not implemented`, `example.com`, `your-app`, `utils.ts` and `helpers.ts` returns 0 hits; every exported symbol has at least one importer.
## Code Templates

Use these as starting points for every implementation. The domain below (bookings, partners, payouts) is the shape of the work this library ships; replace the nouns with the client's own nouns before writing any file, and never leave a blog `Post`/`Comment` model in a client project.

### Eloquent Model

```php
<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

final class Booking extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = ['partner_id', 'customer_name', 'amount', 'status', 'booked_for'];

    protected $casts = [
        'status'     => BookingStatus::class, // backed enum
        'amount'     => 'decimal:2',
        'booked_for' => 'immutable_datetime',
    ];

    // Relationships - always eager-load via ::with() at call site
    public function partner(): BelongsTo
    {
        return $this->belongsTo(Partner::class);
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(Payout::class);
    }

    // Local scope
    public function scopeConfirmed(Builder $query): Builder
    {
        return $query->where('status', BookingStatus::Confirmed);
    }
}
```

### Migration

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('partner_id')->constrained()->cascadeOnDelete();
            $table->string('customer_name');
            $table->decimal('amount', 14, 2);
            $table->string('status')->default('pending');
            $table->timestamp('booked_for')->nullable();
            $table->softDeletes();
            $table->timestamps();

            // every filtered and sorted column is indexed in the same migration
            $table->index(['partner_id', 'status']);
            $table->index('booked_for');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
```

### Policy

```php
<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Booking;
use App\Models\User;

final class BookingPolicy
{
    // Rule (client, 2026-08): a partner sees only their own bookings; admin sees all.
    public function view(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || $booking->partner_id === $user->partner_id;
    }

    // Rule (client, 2026-08): admin approves payouts over Rs 50,000.
    public function approvePayout(User $user, Booking $booking): bool
    {
        return $user->isAdmin() || $booking->amount <= Payout::SELF_APPROVE_LIMIT;
    }
}
```

### Controller (role check, scoped query, pagination)

```php
<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\Request;

final class BookingController extends Controller
{
    public function index(Request $request)
    {
        $this->authorize('viewAny', Booking::class);

        $bookings = Booking::query()
            ->with(['partner', 'payouts'])
            ->when(! $request->user()->isAdmin(), fn ($q) => $q->where('partner_id', $request->user()->partner_id))
            ->confirmed()
            ->latest('booked_for')
            ->paginate(25);

        return BookingResource::collection($bookings);
    }
}
```

### API Resource

```php
<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'customer_name' => $this->customer_name,
            'amount'        => $this->amount,          // decimal:2, never a float
            'status'        => $this->status->value,
            'booked_for'    => $this->booked_for?->toIso8601String(),
            'partner'       => new PartnerResource($this->whenLoaded('partner')),
            'payouts'       => PayoutResource::collection($this->whenLoaded('payouts')),
        ];
    }
}
```

### Money split (one function per stated rule)

```php
<?php

declare(strict_types=1);

namespace App\Services;

final class PartnerShare
{
    // Rule (client, 2026-08): partner gets 70% of the booking after the 2.5% gateway fee.
    // Rounding: half-up to 2 dp; the remainder goes to the platform so the parts always
    // add back up to the booking amount.
    public const PARTNER_PERCENT = '70.00';
    public const GATEWAY_PERCENT = '2.50';

    /** @return array{partner: string, platform: string} amounts as decimal strings */
    public static function split(string $bookingAmount): array
    {
        $afterGateway = bcsub($bookingAmount, bcdiv(bcmul($bookingAmount, self::GATEWAY_PERCENT, 4), '100', 4), 4);
        $partner      = bcdiv(bcmul($afterGateway, self::PARTNER_PERCENT, 4), '100', 2);
        $platform     = bcsub($afterGateway, $partner, 2);

        return ['partner' => $partner, 'platform' => $platform];
    }
}
```

### Queued Job

```php
<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

final class ReleasePayout implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 60;

    public function __construct(
        private readonly Booking $booking,
    ) {}

    public function handle(): void
    {
        // reads a balance then writes it, so it runs in one transaction with a row lock
        DB::transaction(function (): void {
            $partner = $this->booking->partner()->lockForUpdate()->first();
            $share   = PartnerShare::split((string) $this->booking->amount);

            $partner->increment('balance', $share['partner']);
            $this->booking->update(['status' => BookingStatus::PaidOut]);
        });
    }

    public function failed(\Throwable $e): void
    {
        logger()->error('ReleasePayout failed', ['booking' => $this->booking->id, 'error' => $e->getMessage()]);
    }
}
```

### Feature Test (Pest)

```php
<?php

use App\Models\Booking;
use App\Models\Partner;
use App\Models\User;
use App\Services\PartnerShare;

it('shows a partner only their own bookings', function (): void {
    $mine   = Booking::factory()->confirmed()->create();
    $theirs = Booking::factory()->confirmed()->create();
    $user   = User::factory()->partner($mine->partner)->create();

    $this->actingAs($user)
        ->getJson('/api/bookings')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $mine->id);
});

it('refuses a partner reading another partner booking', function (): void {
    $booking = Booking::factory()->create();
    $other   = User::factory()->partner(Partner::factory()->create())->create();

    $this->actingAs($other)
        ->getJson("/api/bookings/{$booking->id}")
        ->assertForbidden();
});

it('splits an amount that does not divide evenly without losing a paisa', function (): void {
    $split = PartnerShare::split('100.01');

    expect(bcadd($split['partner'], $split['platform'], 2))
        ->toBe(bcsub('100.01', bcdiv(bcmul('100.01', '2.50', 4), '100', 4), 2));
});
```

## Validation Checkpoints

Run these at each workflow stage to confirm correctness before proceeding:

| Stage | Command | Expected Result |
|-------|---------|-----------------|
| After migration | `php artisan migrate:status` | All migrations show `Ran` |
| After routing | `php artisan route:list --path=api` | New routes appear with correct verbs |
| After job dispatch | `php artisan queue:work --once` | Job processes without exception |
| After implementation | `php artisan test --coverage` | 0 failures; wrong-role, empty-set and uneven-money tests present; coverage reported |
| Before PR | `./vendor/bin/pint --test` | PSR-12 linting passes |

Any row not matching: stop, fix, re-run the same command, paste the new output. Never proceed on a failed row; never edit the expected result.

## Knowledge Reference

Laravel 10+, Eloquent ORM, PHP 8.2+, API resources, Sanctum/Passport, queues, Horizon, Livewire, Inertia, Octane, Pest/PHPUnit, Redis, broadcasting, events/listeners, notifications, task scheduling

[Documentation](https://jeffallan.github.io/claude-skills/skills/backend/laravel-specialist/)
