# CRITICAL SYSTEM-WIDE REQUIREMENTS — GLOBAL CONSISTENCY, TRACEABILITY & DATA INTEGRITY

> Not: Kullanıcının verdiği ikinci şartnamenin metni, `SARTNAME-FACTORY-INTELLIGENCE.md` ile birlikte geçerli. Değerlendirme `YOL-HARITASI.md` "Küresel tutarlılık şartnamesi" bölümünde.

These requirements are mandatory across the entire application. They are not optional enhancements.

## 1. Automatic Dependency Recalculation

Whenever a production target, recipe, machine clock, resource allocation, factory location, logistics method, or Depot target changes:

* Recalculate every affected production chain automatically.
* Recalculate all upstream raw material requirements and downstream product outputs.
* Update machine counts, clock speeds, power consumption, byproducts, transport requirements, and resource demand.
* Identify every factory and production plan affected by the change.
* Clearly show what changed and why.
* Never silently modify a factory that the user has certified, completed, or locked. Show the proposed changes and request approval first.

## 2. Global Production and Resource Budget

The application must operate with a global production and resource model, not isolated factory calculators.

* Track total production and consumption of every item across all existing and planned factories.
* Prevent multiple factories from unknowingly claiming the same available production capacity.
* Track shared resource nodes, miners, raw material extraction, belts, pipes, power networks, and transport capacity.
* Calculate remaining available capacity after existing commitments.
* Identify shortages, conflicts, bottlenecks, and surplus production.
* When a new factory is planned, account for all existing factories and their resource commitments.
* Show the global balance of every relevant product and raw resource.

## 3. Factory Priorities and Allocation Rules

Allow the user to define factory priorities and resource allocation preferences.

Examples:

* Space Elevator production has priority over optional production.
* Personal Dimensional Depot stock targets have a defined priority.
* A certified factory must not be interrupted without approval.
* A specific factory may receive priority access to a limited resource.
* Surplus production may be directed to another factory, the Dimensional Depot, or the AWESOME Sink.

The system must support configurable priority rules and explain how those rules affect allocation decisions. It must never make hidden allocation decisions.

## 4. Separate Physical Production, Planned Production, Inventory and Depot Data

These are four distinct data categories and must never be mixed:

A. Existing Physical Production:

* Machines and factories actually present in the save file.
* Their recipes, clock speeds, connections, and calculated production capacity.

B. Planned Production:

* Factories and production lines that exist only in the planner.
* Proposed machine counts, recipes, clock settings, and expected outputs.

C. Player Inventory:

* Items currently carried by the player, when available from the save file or manually entered.

D. Dimensional Depot:

* Current stored stock, desired minimum stock, upload requirements, and upgrade limits.

The interface must clearly identify which figures are actual, calculated, planned, estimated, or manually entered. Never present planned production as an existing in-game factory.

## 5. Calculation Transparency and Source Traceability

Every important calculation must be explainable and verifiable.

For production, machine optimization, resource extraction, power, logistics, progression, and Space Elevator requirements, provide:

* The source of the game data.
* The game version to which that data applies.
* The formula used.
* The input values and assumptions.
* Any game mode multipliers applied.
* Whether the result is verified, estimated, manually entered, or unknown.
* The reason behind the recommended machine count, clock speed, recipe, or allocation.

Do not fabricate missing save data or game settings. Use an explicit UNKNOWN state when information cannot be verified. Ask the user for confirmation only when the missing information materially affects the result.

## 6. Automated Regression Testing and Calculation Integrity

Every change to the calculation engine, game data, save parser, or optimization logic must be tested against previously validated cases.

Maintain automated tests for:

* Recipe input/output rates.
* Machine clock speed calculations.
* Underclocking and overclocking.
* Miner tiers, resource purity, and Power Shards.
* Somersloop effects and power calculations.
* Game mode cost and power multipliers.
* Multiple simultaneous production targets.
* Shared intermediate products and global resource allocation.
* Alternative recipes and byproducts.
* Fluids, gases, pipes, and transport constraints.
* Dimensional Depot stock targets and upload limits.
* Space Elevator phases, progression requirements, and completed deliveries.
* Save parser extraction and world analysis.

When a game update or code change modifies a calculation, run the regression suite and identify any previously correct result that has changed.

Never silently overwrite a validated calculation with a different result. Show the difference, explain its cause, and flag any unverified change.

## 7. Global Data Integrity Rule

The entire application must use one consistent source of truth for game data and production calculations.

The map, factory planner, production dashboard, resource analyzer, logistics planner, power calculator, Depot manager, and construction assistant must all read from the same underlying data model.

Avoid separate calculation implementations that can produce contradictory results.

A change made in one module must propagate to every dependent module without creating inconsistent figures.

## 8. Implementation and Approval Rule

Before implementing these requirements:

* Inspect the existing project and identify which capabilities already exist.
* Preserve working functionality and the existing production engine.
* Identify the safest integration approach.
* Add tests before replacing or modifying validated calculation logic.
* Implement in small, verifiable phases.
* Do not perform a major rewrite, delete existing features, or change established behavior without explaining the impact and obtaining approval.

The goal is not merely to make the interface look complete. The goal is to build a reliable, internally consistent Satisfactory Factory Intelligence system whose calculations can be trusted.
