// ============================================================
// PEI — Historical May NDVI Standard Deviation (Metric 2)                             
// Year-to-year variability of May NDVI per farmland pixel (2017–2025)
// ============================================================

// Study area
var pei     = ee.FeatureCollection('projects/direct-plateau-494713-j7/assets/PEI_boundary_4326');
var peiGeom = pei.geometry();
Map.centerObject(peiGeom, 8);

// Agricultural mask using AAFC 2024 land cover
var AG_MIN = 120, AG_MAX = 199, LATEST_YEAR = 2024;

var aciImg = ee.ImageCollection('AAFC/ACI')
  .filterDate(LATEST_YEAR + '-01-01', (LATEST_YEAR + 1) + '-01-01')
  .first()
  .select('landcover')
  .clip(peiGeom);

var agMask = aciImg.gte(AG_MIN).and(aciImg.lte(AG_MAX)).selfMask();

// Settings
var analysisMonth = 5;                                  // May
var baselineYears = [2017,2018,2019,2020,2021,2022,2023,2024,2025];

// Remove clouds, shadows, cirrus, and snow
function maskS2(img) {

  var scl   = img.select('SCL');

  var clear = scl.neq(1)
    .and(scl.neq(3))
    .and(scl.neq(8))
    .and(scl.neq(9))
    .and(scl.neq(10))
    .and(scl.neq(11));

  return img.updateMask(clear);
}

// Add NDVI band
function addNDVI(img) {

  return img.addBands(
    img.normalizedDifference(['B8', 'B4'])
      .rename('NDVI')
  );
}

// Create a May median NDVI image for one year
function mayMedianForYear(year) {

  var start = ee.Date.fromYMD(year, analysisMonth, 1);
  var end   = start.advance(1, 'month');

  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(peiGeom)
    .filterDate(start, end)
    .map(maskS2)
    .map(addNDVI)
    .select('NDVI')
    .median()
    .rename('NDVI')
    .set('year', year);
}

// Build one May median image for each year
var yearlyMedians = ee.ImageCollection(
  baselineYears.map(function(y){
    return mayMedianForYear(y);
  })
);

// Standard deviation across the yearly May medians
// ee.Reducer.stdDev() uses population standard deviation
var stdDev = yearlyMedians
  .reduce(ee.Reducer.stdDev())
  .rename('NDVI_stdDev')
  .clip(peiGeom)
  .updateMask(agMask);

// Display settings
// Light colours = stable, darker red = more variable
var sdPalette = [
  '#ffffcc',
  '#fed976',
  '#fd8d3c',
  '#f03b20',
  '#bd0026'
];

var sdVis = {
  min: 0,
  max: 0.2,
  palette: sdPalette
};

Map.addLayer(
  stdDev,
  sdVis,
  'May NDVI Std Dev (2017-2025)',
  true
);

// Add PEI boundary
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);

// Legend
var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px'
  }
});

legend.add(
  ui.Label(
    'May NDVI Std Dev',
    {fontWeight: 'bold'}
  )
);

legend.add(
  ui.Label(
    'pale = stable   |   dark red = highly variable',
    {fontSize: '12px'}
  )
);

Map.add(legend);

// Export raster for Python
// Export.image.toDrive({
//   image: stdDev.toFloat(),
//   description: 'PEI_NDVI_May_StdDev_2017_2025',
//   folder: 'GEE_Exports',
//   fileNamePrefix: 'PEI_NDVI_May_StdDev_2017_2025',
//   region: peiGeom,
//   scale: 10,
//   crs: 'EPSG:26920',
//   maxPixels: 1e13
// });
