# Astro CSS Splitting Issue Demo

This project demonstrates a CSS bundling issue with Astro when using dynamic imports. Each component generates its own separate CSS file, leading to poor performance due to multiple HTTP requests.

## The Problem

When using dynamic imports in Astro with multiple components, each component's styles are split into individual CSS files. This creates a performance bottleneck as the browser needs to load dozens of separate CSS files instead of a few bundled ones.

![CSS Splitting Issue](docs/issue_too_much_css_file.png)

As shown in the image above, the current setup generates individual CSS files for each component:
- `Component1_astro_astro_type_style_index_0_lang.DsXmLIi8.css`
- `Component1Sub1_astro_astro_type_style_index_0_lang.DpyBOg5I.css`
- `Component1Sub2_astro_astro_type_style_index_0_lang.BLgnHYz1.css`
- And many more...

This results in:
- Multiple HTTP requests for CSS files
- Lower Google Lighthouse scores
- Poor page load performance
- Increased bandwidth usage

## Project Structure

```
src/
├── components/
│   ├── Component1.astro          # Main component with sub-components
│   ├── Component1Sub/
│   │   ├── Component1Sub1.astro  # Each generates its own CSS
│   │   ├── Component1Sub2.astro
│   │   ├── Component1Sub3.astro
│   │   ├── Component1Sub4.astro
│   │   ├── Component1Sub5.astro
│   │   └── Component1Sub6.astro
│   ├── Component2.astro
│   ├── Component3.astro
│   ├── Component4.astro
│   ├── Component5.astro
│   └── Component6.astro
└── pages/
    └── [...pathname].astro       # Dynamic routing with component mapping
```

## Current Configuration

The project uses:
- **Astro v5.12.2** with server-side rendering
- **astro-dynamic-import** for dynamic component loading
- **inlineStylesheets: "never"** to prevent CSS inlining
- **assetsInlineLimit: 0** to force external CSS files

## How to Run

### Prerequisites
- Node.js 18+ 
- pnpm (package manager)

### Installation & Development

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Quick test (build and run server)
pnpm run build && node dist\server\entry.mjs
```

The development server will start at `http://localhost:4321`

### Testing the Issue

1. Visit `http://localhost:4321/1` to load Component1
2. Open browser DevTools → Network tab
3. Notice multiple CSS files being loaded separately
4. Test other routes: `/2`, `/3`, `/4`, `/5`, `/6`
5. Run Google Lighthouse audit to see performance impact

## The Challenge

**Goal**: Continue using dynamic imports, but find a way to merge the generated CSS back into just 1–3 bundles.

**Current Issue**: Each component generates its own CSS file, creating dozens of separate HTTP requests.

**Desired Outcome**: 
- Keep dynamic import functionality
- Reduce CSS files to 1-3 consolidated bundles
- Improve Google Lighthouse scores
- Maintain component-scoped styling

## Potential Solutions to Explore

1. **CSS Bundling Configuration**: Modify Vite/Astro build settings to group CSS files
2. **Manual CSS Extraction**: Extract styles to shared CSS files
3. **Build-time CSS Merging**: Custom build step to combine CSS files
4. **Astro Integration**: Create custom integration for CSS bundling
5. **Vite Plugin**: Use or create Vite plugin for CSS consolidation

## Technical Details

- **Framework**: Astro 5.12.2
- **Rendering**: Server-side rendering (SSR)
- **Styling Strategy**: Class-based scoped styles
- **Dynamic Loading**: astro-dynamic-import integration
- **Build Tool**: Vite (underlying Astro build system)

## Contributing

If you have ideas or solutions for consolidating the CSS bundles while maintaining dynamic imports, please feel free to contribute!
