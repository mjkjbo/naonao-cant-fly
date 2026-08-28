# Runtime scripts

- `bootstrap/`: scene entry and gray-box composition.
- `core/`: game state and flow coordination.
- `gameplay/player/`: frame-rate independent flight model, controller, and view.
- `input/`: single-touch press/release lifecycle.
- `platform/`, `services/`, `ui/`, `debug/`: reserved module boundaries for later milestones.

The M1 scene only needs a Canvas with `PrototypeBootstrap`. All prototype nodes are built at runtime so the flight loop remains easy to inspect and replace.
