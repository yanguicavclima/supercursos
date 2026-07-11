## Purpose

Defines the product's brand identity — the "Supercursos" product name, the "S" logo mark used across the navbar/favicon/Apple touch icon, and the navy/red/green brand color palette exposed as CSS custom properties — so all user-visible surfaces present a consistent, rebranded identity.

## Requirements

### Requirement: Product Name
The system SHALL present the product name as "Supercursos" in all user-visible locations, including the browser tab title, the login screen, and the navbar.

#### Scenario: Browser tab title
- **WHEN** a user loads any page of the application
- **THEN** the browser tab title and page metadata SHALL read "Supercursos" (not "WattLearn" or "WattLearnHouse")

#### Scenario: Login screen branding
- **WHEN** a user views the login page
- **THEN** the displayed product name SHALL be "Supercursos"

#### Scenario: Navbar branding
- **WHEN** an authenticated user views the navbar on any course page
- **THEN** the displayed product name SHALL be "Supercursos"

### Requirement: Logo Mark
The system SHALL render the product's logo mark (used in the navbar, favicon, and Apple touch icon) as a single bold "S" letter centered in a solid-color rounded badge, replacing the prior "W" mark, while preserving the badge shape and style.

#### Scenario: In-app logomark
- **WHEN** the `Logomark` component is rendered anywhere in the app
- **THEN** it SHALL display the letter "S" (not "W") inside a rounded badge using the brand navy background color

#### Scenario: Favicon
- **WHEN** a browser requests the site favicon
- **THEN** the generated icon SHALL show a bold "S" on the brand navy background

#### Scenario: Apple touch icon
- **WHEN** a device requests the Apple touch icon
- **THEN** the generated icon SHALL show a bold "S" on the brand navy background, consistent with the favicon

### Requirement: Brand Color Palette
The system SHALL define its brand colors using the palette: navy `#000096`, red `#DB251D`, and green `#049040`, exposed as CSS custom properties consumed by existing brand utility classes (`bg-brand-navy`, `text-brand-gold`, etc.) so that all current brand-colored UI elements (navbar, buttons, progress indicators, quiz highlighting, course cards) render in the new palette without behavioral changes.

#### Scenario: Primary brand color
- **WHEN** any UI element uses the primary brand color token (e.g. navbar background, active navigation state, login screen background)
- **THEN** it SHALL render using navy `#000096`

#### Scenario: Accent brand color
- **WHEN** any UI element uses the brand accent color token (e.g. progress bar fill, active quiz option, course badges)
- **THEN** it SHALL render using red `#DB251D` (or its darker variant for text-on-tint contexts)

#### Scenario: Palette availability for future use
- **WHEN** a developer inspects the brand color tokens in `globals.css`
- **THEN** a green `#049040` token SHALL be defined alongside navy and red, available for future semantic use (e.g. success states)
