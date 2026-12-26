# Website content and reporting

Import the components from `@evenkit/ui` and load `@evenkit/tokens/css` followed by `@evenkit/ui/css`.

`PricingComparison` takes plans, a feature list, and an asynchronous `onChoose(planId, interval, { signal })` callback. Resolve after the application accepts the selection; throw to show a retryable error. The component prevents concurrent selections and aborts on unmount or `contextKey` changes. The application owns checkout, billing authorization, and persistence. Display prices are explicit strings so the component never invents tax or billing calculations.

`Testimonials`, `LogoStrip`, and `TeamSection` render application-supplied content. `ResourceIndex` filters resources and case studies by query, category, and type, resets pagination when filters change, and opens through `onOpen` or a validated navigation URL. `ImageGallery` opens an image dialog with Previous/Next controls, arrow keys, Escape, and focus restoration. Supply meaningful image alternatives and approved quotes. The product and studio examples in `apps/catalog/src/content-website-example.tsx` use explicitly fictional content.

`DonutChart`, `Sparkline`, `ScatterPlot`, and `Heatmap` use the existing `ChartFrame` keyboard inspector and data table. Each requires a written `summary`. Arrow keys inspect values, Home and End jump to the boundaries, and Escape dismisses the inspector. Pointer and touch selection are also supported. All four accept loading, error, and retry props; missing values remain distinguishable from zero.

Donuts accept one series and nonnegative category values. The center shows the total until a category is selected, then its percentage; zero totals display an empty ring and 0%. Sparklines show the latest measured value, preserve gaps for missing observations, and use the observed range. Scatter coordinates are supplied as `{ id, label, x, y }`; include units in `xLabel` and `yLabel`. A point with either coordinate missing remains in the accessible table and is not plotted. Heatmaps use named row and column axes; omitted cells are missing measurements. Duplicate coordinates, unknown axes, and matrices above 2,500 cells are rejected. Heatmap arrow keys inspect cells in row order; the accessible table includes both coordinates.

`ChartFrame` accepts an optional `legend` node for charts whose marks do not represent separate series. Omit it for the default series legend, or pass `null` when a chart supplies its own category or scale legend. Coordinate plots use a single observation marker while retaining both coordinates in the inspector and table.

The catalog entries `#website-content` and `#chart-extensions` contain complete copyable examples and controls for exercising failure and empty states.
