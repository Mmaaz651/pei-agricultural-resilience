# PEI agricultural resilience: early-season NDVI scripts

Google Earth Engine scripts that map how green the farmland of Prince Edward Island was in May 2026 compared with the same month in 2017 to 2025, at 10 m resolution from Sentinel-2.

These are the first scripts from my honours thesis, *Monitoring agricultural resilience to hydroclimatic stress in Prince Edward Island*, supervised by Dr. Sara Sadri at the University of Prince Edward Island. The full thesis pipeline stays with the lab until the work is published.

## Scripts

Run them in order in the [Earth Engine Code Editor](https://code.earthengine.google.com/). Each one is self-contained.

| Script | What it produces |
| --- | --- |
| `01_PEI_Boundary.js` | The study area outline. |
| `02_PEI_Agricultural_Mask.js` | Farmland mask from the AAFC Annual Crop Inventory (classes 120 to 199), with land cover legends for 2017 to 2024. |
| `03_PEI_May2026_NDVI.js` | Median NDVI for May 2026 on farmland. |
| `04_PEI_Historical_May_NDVI.js` | Baseline: the May median for each year 2017 to 2025, then the median across years. |
| `05_PEI_Historical_May_p10_NDVI.js` | The 10th percentile of May NDVI per pixel across the baseline years. |
| `06_PEI_May2026_NDVI_Anomaly.js` | May 2026 NDVI minus the baseline median. |
| `07_PEI_May2026_BelowP10_EarlyWarning.js` | Pixels where May 2026 NDVI is below the 10th percentile. |
| `08_PEI_Historical_May_StdDev_NDVI.js` | Year-to-year standard deviation of May NDVI per pixel. |

## Method

- **Imagery:** Sentinel-2 surface reflectance (`COPERNICUS/S2_SR_HARMONIZED`).
- **Cloud masking:** per pixel, using the scene classification (SCL) band to remove cloud, shadow, cirrus and snow.
- **Farmland:** pixels in agricultural classes of the 2024 AAFC Annual Crop Inventory (`AAFC/ACI`).
- **Baseline:** one median image per year first, so a year with many clear images does not outweigh a cloudy year.
- **Outputs:** map layers with legends, and GeoTIFF exports to Google Drive.

## To run

You need an Earth Engine account. The scripts load the PEI boundary from an asset in my project; replace that path with your own boundary asset.
