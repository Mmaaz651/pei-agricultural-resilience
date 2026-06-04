// ============================================================
// PEI — Historical May p10 NDVI (Metric / baseline threshold)
// 10th-percentile of May NDVI per farmland pixel (2017-2025)
// The low-but-not-rare level a pixel undercuts about one year in ten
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

// Build a May median NDVI image for one year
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

// Create one May median image for each year
var yearlyMedians = ee.ImageCollection(
  baselineYears.map(function(y){
    return mayMedianForYear(y);
  })
);

// Calculate the 10th percentile across yearly May medians
var p10 = yearlyMedians
  .reduce(ee.Reducer.percentile([10]))
  .rename('NDVI_p10')
  .clip(peiGeom)
  .updateMask(agMask);

// NDVI display settings
var ndviPalette = [
  '#a50026','#d73027','#f46d43','#fdae61','#fee08b',
  '#d9ef8b','#a6d96a','#66bd63','#1a9850','#006837'
];

var ndviVis = {
  min: 0,
  max: 0.8,
  palette: ndviPalette
};

Map.addLayer(
  p10,
  ndviVis,
  'May NDVI p10 (2017-2025)',
  true
);

// Add PEI boundary
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);

// Simple legend panel
var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px'
  }
});

legend.add(
  ui.Label(
    'May NDVI p10 (2017-2025)',
    {fontWeight: 'bold'}
  )
);

legend.add(
  ui.Label(
    'red = historically low   |   green = historically high',
    {fontSize: '12px'}
  )
);

Map.add(legend);

// Export raster for Python if needed
// Export.image.toDrive({
//   image: p10.toFloat(),
//   description: 'PEI_NDVI_May_p10_2017_2025',
//   folder: 'GEE_Exports',
//   fileNamePrefix: 'PEI_NDVI_May_p10_2017_2025',
//   region: peiGeom,
//   scale: 10,
//   crs: 'EPSG:26920',
//   maxPixels: 1e13
// });
