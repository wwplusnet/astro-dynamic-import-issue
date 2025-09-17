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

## 💡 Proposed Solution: Runtime CSS Merging with Middleware

I have an idea to solve this issue using **Astro Middleware** for runtime CSS merging. The approach works as follows:

### How it Works:

1. **Intercept HTML Response**: Middleware catches the HTML response before sending to browser
2. **Extract CSS Links**: Parse and extract all `<link rel="stylesheet" href="/_astro/*.css">` from HTML
3. **Merge CSS Content**: Read all individual CSS files and combine them into one
4. **Generate Hash**: Create unique hash based on CSS file combination for caching
5. **Virtual CSS Endpoint**: Serve merged CSS through virtual endpoint `/_astro/.merge.[hash].css`
6. **Replace Links**: Remove individual CSS links and insert single merged CSS link

### Implementation Preview:

```typescript
// Middleware intercepts CSS requests and HTML responses
export const onRequest = defineMiddleware(async (context, next) => {
  // Serve merged CSS files
  if (/.*\.merge\.[a-z0-9]+\.css/.test(url.pathname)) {
    return new Response(cachedMergedCSS, {
      headers: { "Content-Type": "text/css" }
    });
  }
  
  // Process HTML and merge CSS links
  const response = await next();
  let html = await response.text();
  
  // Extract CSS links, merge content, replace with single link
  // ... merging logic ...
  
  return new Response(modifiedHTML);
});
```

### Benefits:
- ✅ **Runtime solution**: No build-time changes needed
- ✅ **Dynamic**: Works with any CSS combination
- ✅ **Caching**: Same CSS combo = same hash = cache hit
- ✅ **Performance**: Multiple CSS requests → Single request
- ✅ **Maintains functionality**: Dynamic imports still work
- ✅ **Superior to inline CSS**: External CSS files can be cached by browsers, reducing HTML size
- ✅ **Template reusability**: Shared templates benefit from efficient caching strategy

### CSS Caching Strategy:
This approach enables efficient caching patterns for different page templates:

```
abc.com/          → loads global.css + home.css
abc.com/post1     → loads global.css + post.css  
abc.com/post2     → loads global.css + post.css
abc.com/post3     → loads global.css + post.css
abc.com/other     → loads global.css + other-template.css
```

**Note**: `post.css` is not a static component file, but dynamically built from CMS blocks that compose the post template. Each post may use different combinations of blocks (hero, text, gallery, video, etc.), but posts with the same block combination will share the same cached CSS file.

**Why this is better than inline CSS:**
- **Cacheable**: Browser can cache CSS files across page visits
- **Smaller HTML**: CSS is external, reducing HTML payload size
- **Template efficiency**: Multiple pages using same template/block combination share cached CSS
- **CMS flexibility**: Dynamic block-based templates still benefit from CSS caching
- **Network optimization**: Global styles (nav, footer) cached once for entire site

### ✅ Resolved Issues:
- ✅ **Global CSS Strategy**: Implemented separation between global styles (Nav, Footer) and component-specific styles
- ✅ **Memory Management**: CSS cache is efficiently managed with hash-based deduplication

### Potential Issues:
- ⚠️ **CSS order**: Need to maintain proper CSS specificity

## 🤝 Looking for Community Input

I've implemented a working prototype of this middleware solution, but I'd love to get feedback from the community:

1. **Is this approach sound?** Are there any major flaws I'm missing?
2. **CSS ordering**: Best practices for maintaining CSS specificity when merging?
3. **Alternative approaches**: Are there better ways to solve this in Astro?

### Other Solutions Worth Exploring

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

## 🚀 Current Status

- ✅ **Problem identified**: Multiple CSS files causing performance issues
- ✅ **Prototype implemented**: Runtime CSS merging middleware working
- 🔄 **Seeking feedback**: Community input on approach and improvements
- ⏳ **Next steps**: Refine solution based on community feedback

## Contributing & Discussion

**I'm looking for community input on this middleware approach!** 

If you have experience with:
- Astro middleware patterns
- CSS bundling strategies  
- Memory management in Node.js
- Performance optimization techniques

Please share your thoughts! You can:

1. **Review the code** in `src/middleware.ts` 
2. **Test the approach** by running this demo
3. **Share feedback** on potential improvements
4. **Suggest alternatives** if you know better solutions

**Discussion points I'm particularly interested in:**
- Is the runtime middleware approach viable for production?
- Better strategies for CSS ordering and maintaining specificity?
- Alternative build-time solutions that maintain dynamic imports?

**Let's solve this together!** 🤝
