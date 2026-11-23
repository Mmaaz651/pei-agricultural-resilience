// ============================================================
// PEI — May 2026 NDVI Anomaly (Metric 6)
// Anomaly = May 2026 NDVI  −  Historical May Median NDVI (2017–2025)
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
var currentYear   = 2026;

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

// May 2026 NDVI
var ndvi2026 = mayMedianForYear(currentYear);

// Historical May median from all yearly May medians
var yearlyMedians = ee.ImageCollection(
  baselineYears.map(function(y){
    return mayMedianForYear(y);
  })
);

var baselineMedian = yearlyMedians
  .median()
  .rename('NDVI');

// NDVI anomaly = 2026 NDVI minus historical median
var anomaly = ndvi2026
  .subtract(baselineMedian)
  .rename('NDVI_anomaly')
  .clip(peiGeom)
  .updateMask(agMask);

// Display settings
// Red = below normal, green = above normal
var anomalyPalette = [
  '#a50026', '#d73027', '#f46d43', '#fdae61', '#fee08b',
  '#ffffbf',
  '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850', '#006837'
];

// Symmetric display range centred on zero
var anomalyVis = {
  min: -0.3,
  max: 0.3,
  palette: anomalyPalette
};

Map.addLayer(
  anomaly,
  anomalyVis,
  'May 2026 NDVI Anomaly',
  true
);

// Add PEI boundary
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);

// Export anomaly raster
Export.image.toDrive({
  image: anomaly.toFloat(),
  description: 'PEI_NDVI_May2026_Anomaly',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_NDVI_May2026_Anomaly',
  region: peiGeom,
  scale: 10,
  crs: 'EPSG:26920',
  maxPixels: 1e13
});
