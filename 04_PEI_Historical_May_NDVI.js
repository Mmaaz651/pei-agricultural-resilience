// ============================================================
// PEI — Historical May Median NDVI Baseline (2017–2025)
// Approach B: per-year May median, then median across the years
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

// Remove clouds, shadows, cirrus, and snow using the SCL band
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

// Add NDVI as a new band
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

// Build one median image for each baseline year
var yearlyImages  = baselineYears.map(function(y){
  return mayMedianForYear(y);
});

var yearlyMedians = ee.ImageCollection(yearlyImages);

// Final baseline created from the median of all yearly medians
// This gives each year equal influence
var baseline = yearlyMedians
  .median()
  .clip(peiGeom)
  .updateMask(agMask);

// NDVI display settings
var ndviPalette = [
  '#a50026', '#d73027', '#f46d43', '#fdae61', '#fee08b',
  '#ffffbf', '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850', '#006837'
];

var ndviVis = {
  min: 0,
  max: 0.9,
  palette: ndviPalette
};

// Add each yearly May median to the map
// Layers start hidden and can be turned on manually
for (var i = 0; i < baselineYears.length; i++) {

  var y    = baselineYears[i];

  var yImg = ee.Image(yearlyImages[i])
    .clip(peiGeom)
    .updateMask(agMask);

  Map.addLayer(
    yImg,
    ndviVis,
    'May median NDVI ' + y,
    false
  );
}

// Add the final baseline layer
Map.addLayer(
  baseline,
  ndviVis,
  'May median NDVI BASELINE 2017-2025',
  true
);

// Add the PEI boundary
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);

// Export the baseline raster
Export.image.toDrive({
  image: baseline.toFloat(),
  description: 'PEI_NDVI_May_Baseline_2017_2025',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_NDVI_May_Baseline_2017_2025',
  region: peiGeom,
  scale: 10,
  crs: 'EPSG:26920',
  maxPixels: 1e13
});
