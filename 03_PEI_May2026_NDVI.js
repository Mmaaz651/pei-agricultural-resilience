// ============================================================
// PEI — May 2026 Sentinel-2 NDVI (agricultural land only)
// ============================================================

// Study area
var pei     = ee.FeatureCollection('projects/direct-plateau-494713-j7/assets/PEI_boundary_4326');
var peiGeom = pei.geometry();
Map.centerObject(peiGeom, 8.5); 

// Rebuild the agricultural mask using AAFC 2024 data
var AG_MIN      = 120; 
var AG_MAX      = 199;
var LATEST_YEAR = 2024;

var aciImg = ee.ImageCollection('AAFC/ACI')
  .filterDate(LATEST_YEAR + '-01-01', (LATEST_YEAR + 1) + '-01-01')
  .first()
  .select('landcover') 
  .clip(peiGeom);

// Keep only agricultural pixels
var agMask = aciImg.gte(AG_MIN).and(aciImg.lte(AG_MAX)).selfMask();

// Select the month to analyse
var analysisYear  = 2026;
var analysisMonth = 5;        // 5 = May

var start = ee.Date.fromYMD(analysisYear, analysisMonth, 1);
var end   = start.advance(1, 'month');   // first day of next month

// Load Sentinel-2 images over PEI for the selected month
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(peiGeom)
  .filterDate(start, end);

print('Sentinel-2 images in window:', s2.size());

// Remove clouds, shadows, cirrus, and snow using the SCL band
// Removed classes: 1, 3, 8, 9, 10, 11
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

// Calculate NDVI for each image
// NDVI = (B8 - B4) / (B8 + B4)
function addNDVI(img) {

  var ndvi = img.normalizedDifference(['B8', 'B4'])
    .rename('NDVI');

  return img.addBands(ndvi);
}

var s2clean = s2.map(maskS2).map(addNDVI);

// Create a median NDVI composite for the month
var ndviMonth = s2clean.select('NDVI')
  .median()
  .clip(peiGeom);

// Keep NDVI values only over farmland
var ndviAg = ndviMonth.updateMask(agMask);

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

Map.addLayer(
  ndviAg,
  ndviVis,
  'NDVI ' + analysisYear + '-' + analysisMonth + ' (farmland)'
);

// Add the PEI boundary for reference
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);


// Count the number of valid observations at each pixel
// Only cloud-free pixels remain after masking
var validCount = s2clean.select('NDVI')
  .count()
  .clip(peiGeom);

// Apply the farmland mask
var validCountAg = validCount.updateMask(agMask);

// Display settings for observation count
// Red = fewer observations, green = more observations
var countPalette = ['#d73027', '#fdae61', '#fee08b', '#a6d96a', '#1a9850'];

var countVis = {
  min: 0,
  max: 19,
  palette: countPalette
};

Map.addLayer(
  validCountAg,
  countVis,
  'Valid observation count ' + analysisYear + '-' + analysisMonth + ' (farmland)'
);


// Print all Sentinel-2 acquisition dates for the month
var dates = s2.aggregate_array('system:time_start')
  .map(function(t){ 
    return ee.Date(t).format('YYYY-MM-dd'); 
  })
  .distinct();

print('Distinct acquisition dates in May 2026:', dates);


// Export the NDVI raster
Export.image.toDrive({
  image: ndviAg.toFloat(),
  description: 'PEI_NDVI_May2026',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_NDVI_May2026',
  region: peiGeom,
  scale: 10,                 // Sentinel-2 native resolution
  crs: 'EPSG:26920',         // UTM Zone 20N
  maxPixels: 1e13
});

// Export the valid observation count raster
Export.image.toDrive({
  image: validCountAg.toInt16(),
  description: 'PEI_NDVI_Count_May2026',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_NDVI_Count_May2026',
  region: peiGeom,
  scale: 10,
  crs: 'EPSG:26920',
  maxPixels: 1e13
});
