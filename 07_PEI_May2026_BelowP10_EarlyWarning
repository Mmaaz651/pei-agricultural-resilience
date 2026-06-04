// ============================================================
// PEI — May 2026 Below-p10 Early-Warning Vegetation Stress (Metric 7)
// Flag = 1 where  May 2026 NDVI  <  Historical May p10 (2017–2025)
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

// Historical May p10 from the yearly May medians
var yearlyMedians = ee.ImageCollection(
  baselineYears.map(function(y){
    return mayMedianForYear(y);
  })
);

var p10 = yearlyMedians
  .reduce(ee.Reducer.percentile([10]))
  .rename('NDVI');

// Flag pixels where 2026 NDVI falls below the historical p10
var flag = ndvi2026.lt(p10)
  .rename('below_p10')
  .clip(peiGeom)
  .updateMask(agMask);

// Display settings
// Grey = normal, red = flagged
var flagVis = {
  min: 0,
  max: 1,
  palette: ['#e0e0e0', '#d7191c']
};

Map.addLayer(
  flag,
  flagVis,
  'May 2026 below-p10 (1 = flagged)',
  true
);

// Add PEI boundary
Map.addLayer(
  ee.Image().byte().paint(pei, 0, 1),
  {palette: ['#333333']},
  'PEI boundary'
);

// Simple legend
var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px'
  }
});

legend.add(
  ui.Label(
    'May 2026 Early-Warning',
    {fontWeight: 'bold'}
  )
);

function row(color, text) {

  return ui.Panel({
    widgets: [
      ui.Label('', {
        backgroundColor: color,
        padding: '8px',
        margin: '4px'
      }),
      ui.Label(text, {
        margin: '4px'
      })
    ],
    layout: ui.Panel.Layout.Flow('horizontal')
  });
}

legend.add(row('#d7191c', 'Below p10 (flagged stress)'));
legend.add(row('#e0e0e0', 'Not below p10 (normal)'));

Map.add(legend);

// Calculate flagged farmland area
var pixHa = ee.Image.pixelArea().divide(10000);

var flaggedHa = pixHa.updateMask(flag.eq(1)).reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: peiGeom,
  scale: 10,
  maxPixels: 1e13
});

var totalHa = pixHa.updateMask(agMask).reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: peiGeom,
  scale: 10,
  maxPixels: 1e13
});

print('Flagged farmland (ha):', flaggedHa.get('area'));
print('Total farmland (ha):', totalHa.get('area'));

// Export raster for Python
Export.image.toDrive({
  image: flag.toByte(),
  description: 'PEI_May2026_BelowP10',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_May2026_BelowP10',
  region: peiGeom,
  scale: 10,
  crs: 'EPSG:26920',
  maxPixels: 1e13
});
