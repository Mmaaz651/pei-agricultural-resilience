// Study area
var pei = ee.FeatureCollection('projects/direct-plateau-494713-j7/assets/PEI_boundary_4326');
var peiGeom = pei.geometry();
Map.centerObject(pei, 8.5);   

// Load AAFC Annual Crop Inventory data (2017-2024)
var aci = ee.ImageCollection('AAFC/ACI').filterDate('2017-01-01', '2025-01-01');
print('AAFC years loaded:', aci.size());

// Settings
var AG_MIN = 120;          // start of agricultural classes
var AG_MAX = 199;
var LATEST_YEAR = 2024;    // update when a newer AAFC layer becomes available
var MIN_HA = 50;           // only show classes larger than this in the legend
var LC_MAX = 20;           // maximum number of land cover classes shown
var years = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
var yearColors = ['e41a1c','ff7f00','ffff33','4daf4a','377eb8','984ea3','a65628','f781bf'];

// AAFC class values, colours, and labels
var ACI_VALUES = [10,20,30,34,35,50,60,80,85,110,120,121,122,130,131,132,133,134,135,136,
  137,138,139,140,141,142,143,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,
  160,161,162,163,167,168,174,175,176,177,178,179,180,181,182,183,185,188,189,190,191,192,
  193,194,195,196,197,198,199,200,210,220,230];
var ACI_PALETTE = ['000000','3333ff','996666','cc6699','e1e1e1','ffff00','666666','993399',
  '501b50','cccc00','cc6600','ff9933','ffcc33','7899f6','ff9900','660000','dae31d','99cc00',
  'd2db25','d1d52b','cacd32','c3c63a','b9bc44','a7b34d','b9c64e','999900','e9e2b1','809769',
  '92a55b','ffff99','98887c','799b93','5ea263','52ae77','41bf7a','d6ff70','8c8cff','d6cc00',
  'ff7f00','315491','cc9933','5ea296','896e43','996633','8f6c3d','b6a472','82654a','a39069',
  'b85900','b74b15','ff8a8a','ffcccc','6f55ca','ffccff','dc5424','d05a30','d20000','cc0000',
  'dc3200','ff6666','c5453b','7442bd','ffcc99','b5fb05','ccff05','07f98c','00ffcc','cc33cc',
  '8e7672','b1954f','749a66','009900','006600','00cc00','cc9900'];
var ACI_NAMES = ['Cloud','Water','Exposed Land & Barren','Urban & Developed','Greenhouses',
  'Shrubland','Forest Fire/Burnt','Wetland','Peatland','Grassland',
  'Agriculture (undiff.)','Cropland','Pasture & Forages','Too Wet to Seed','Fallow',
  'Cereals','Barley','Other Grains','Millet','Oats','Rye','Spelt','Triticale','Wheat',
  'Switchgrass','Sorghum','Quinoa','Winter Wheat','Spring Wheat','Corn for Grain','Tobacco',
  'Ginseng','Oilseeds','Borage','Camelina','Canola & Rapeseed','Flaxseed','Mustard','Safflower',
  'Sunflower','Soybeans','Other Oilseeds','Pulses','Other Pulses','Peas','Chickpeas','Beans',
  'Fababeans','Lentils','Vegetables','Tomatoes','Potatoes','Sugarbeets','Other Vegetables',
  'Fruits','Berries','Blueberry','Cranberry','Other Berries','Orchards','Other Fruits',
  'Vineyards','Hops','Sod','Herbs','Nursery','Buckwheat','Canaryseed','Hemp','Vetch',
  'Other Crops','Forest (undiff.)','Coniferous','Broadleaf','Mixedwood'];

// Get the latest available land cover image
var latestImg = aci
  .filterDate(LATEST_YEAR + '-01-01', (LATEST_YEAR + 1) + '-01-01')
  .first().select('landcover').clip(peiGeom);

// Full land cover layer for the latest year
var aciIdx = latestImg.remap(ACI_VALUES, ee.List.sequence(0, ACI_VALUES.length - 1));
Map.addLayer(aciIdx, {min: 0, max: ACI_VALUES.length - 1, palette: ACI_PALETTE},
             'AAFC Land Cover ' + LATEST_YEAR + ' (all classes)', false);

// Crop classes only (120-199)
var crops = latestImg.updateMask(latestImg.gte(AG_MIN).and(latestImg.lte(AG_MAX)));
var cropsIdx = crops.remap(ACI_VALUES, ee.List.sequence(0, ACI_VALUES.length - 1));
Map.addLayer(cropsIdx, {min: 0, max: ACI_VALUES.length - 1, palette: ACI_PALETTE},
             'PEI Crop Inventory ' + LATEST_YEAR + ' (crops only)', false);

// Agricultural mask for each year
years.forEach(function (yr, i) { 
  var img = aci
    .filterDate(yr + '-01-01', (yr + 1) + '-01-01')
    .first().select('landcover').clip(peiGeom);
  var agYear = img.gte(AG_MIN).and(img.lte(AG_MAX)).selfMask();
  Map.addLayer(agYear, {palette: [yearColors[i]]}, 'Agricultural Mask ' + yr, false);
});

// Agricultural mask for the latest year
var agMask = latestImg.gte(AG_MIN).and(latestImg.lte(AG_MAX)).selfMask();
Map.addLayer(agMask, {palette: ['00AA00']}, 'PEI Agricultural Mask ' + LATEST_YEAR, true);

// Calculate agricultural area for a quick check
var agAreaHa = agMask.multiply(ee.Image.pixelArea())
  .reduceRegion({reducer: ee.Reducer.sum(), geometry: peiGeom, scale: 30, maxPixels: 1e13})
  .values().get(0);
print('Agricultural area ' + LATEST_YEAR + ' (ha):', ee.Number(agAreaHa).divide(10000));

// Add the PEI outline on top of the layers
var outline = ee.Image().byte().paint({featureCollection: pei, color: 1, width: 2});
Map.addLayer(outline, {palette: ['FF0000']}, 'PEI boundary');

// ================= LEGENDS =================
// Land Cover and Crop Inventory legends start hidden
// Checkboxes at the bottom-right can toggle them on or off
var lcLegend   = ui.Panel({style: {position: 'top-left',    padding: '8px 12px', shown: false}});
var cropLegend = ui.Panel({style: {position: 'bottom-left', padding: '8px 12px', shown: false}});
Map.add(lcLegend);
Map.add(cropLegend);

// Adds title and colour rows to a legend panel
function fillLegend(panel, title, items) {
  panel.clear();
  panel.add(ui.Label(title, {fontWeight: 'bold', fontSize: '13px', margin: '0 0 6px 0'}));
  items.forEach(function (it) {
    var box = ui.Label('', {backgroundColor: '#' + it[0], padding: '8px', margin: '0 6px 0 0'});
    var lab = ui.Label(it[1], {margin: '0', fontSize: '11px'});
    panel.add(ui.Panel([box, lab], ui.Panel.Layout.Flow('horizontal')));
  });
}

// Calculates class areas and builds the legend automatically
function buildAutoLegend(panel, title, classImage, maxItems) {
  var areaByClass = ee.Image.pixelArea().addBands(classImage.rename('class'))
    .reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'class'}),
      geometry: peiGeom, scale: 30, maxPixels: 1e13
    });   
  areaByClass.evaluate(function (result) {
    var groups = result.groups;
    groups.sort(function (a, b) { return b.sum - a.sum; });   // sort from largest to smallest
    var items = [];
    groups.forEach(function (g) {
      if (g.sum / 10000 < MIN_HA) { return; }       // ignore very small patches
      var idx = ACI_VALUES.indexOf(g['class']);
      if (idx === -1) { return; }
      items.push([ACI_PALETTE[idx], ACI_NAMES[idx]]);
    });
    if (maxItems) { items = items.slice(0, maxItems); }   // limit the number of rows
    fillLegend(panel, title, items);
  });
}

// Build the legend contents
buildAutoLegend(lcLegend,   'Land Cover',     latestImg, LC_MAX);
buildAutoLegend(cropLegend, 'Crop Inventory', crops);

// Agricultural mask legend
var maskLegend = ui.Panel({style: {position: 'top-right', padding: '8px 12px'}});
fillLegend(maskLegend, 'Agricultural Mask (' + LATEST_YEAR + ')', [['00AA00', 'Agricultural land']]);
Map.add(maskLegend);

// Panel with checkboxes for showing or hiding legends
var legendControl = ui.Panel({style: {position: 'bottom-right', padding: '8px 12px'}});
legendControl.add(ui.Label('Show legend', {fontWeight: 'bold', fontSize: '13px', margin: '0 0 6px 0'}));
Map.add(legendControl);

var lcBox = ui.Checkbox('Land Cover', false);
lcBox.onChange(function (checked) { lcLegend.style().set('shown', checked); });
legendControl.add(lcBox);

var cropBox = ui.Checkbox('Crop Inventory', false);
cropBox.onChange(function (checked) { cropLegend.style().set('shown', checked); });
legendControl.add(cropBox);



// Export the 2024 land cover image to Google Drive
// Export.image.toDrive({
//   image: latestImg.toInt16(),
//   description: 'PEI_ACI_2024',
//   folder: 'GEE_Exports',
//   fileNamePrefix: 'PEI_ACI_2024',
//   region: peiGeom,
//   scale: 30,
//   crs: 'EPSG:3347',
//   maxPixels: 1e13
// });

Export.image.toDrive({
  image: latestImg.toInt16(),
  description: 'PEI_ACI_2024',
  folder: 'GEE_Exports',
  fileNamePrefix: 'PEI_ACI_2024',
  region: peiGeom,
  scale: 30, 
  crs: 'EPSG:26920',          // UTM Zone 20N projection for PEI
  maxPixels: 1e13
});
