// ---- 1. Load the PEI boundary from Assets ----
var pei = ee.FeatureCollection('projects/direct-plateau-494713-j7/assets/PEI_boundary_4326');

// ---- 2. Move the map view to PEI ----
Map.centerObject(pei, 8.5);

// ---- 3. Draw the island boundary as an outline ----
// Using paint() here avoids filling the polygon
var outline = ee.Image().byte().paint({
  featureCollection: pei,  // boundary layer
  color: 1,                // temporary pixel value
  width: 2                 // outline width
});
Map.addLayer(outline, {palette: ['FF0000']}, 'PEI boundary');

// ---- 4. Add a light fill underneath the outline ----
Map.addLayer(pei, {color: 'FF9800'}, 'PEI fill', true, 1);  // final value controls transparency

// ---- 5. Print some details in the Console ----
print('PEI FeatureCollection:', pei);                            // view asset information
print('Area (hectares):', pei.geometry().area(1).divide(10000)); // convert square metres to hectares
