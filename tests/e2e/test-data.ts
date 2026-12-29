/**
 * In-memory upload fixtures shared by the E2E specs.
 *
 * Keeping each fixture in the test source makes the suite independent of
 * local files and available in clean CI checkouts.
 */

import { Buffer } from "node:buffer";
import { gzipSync } from "node:zlib";

/** A named in-memory file accepted by Playwright's `setInputFiles`. */
export interface TestFile {
  /** Filename presented to the application. */
  name: string;
  /** MIME type presented to the browser. */
  mimeType: string;
  /** File contents. */
  buffer: Buffer;
}

const GPX_FILES: TestFile[] = [
  {
    name: "first-route.gpx",
    mimeType: "application/gpx+xml",
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="mapper-e2e" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>First route</name><trkseg>
    <trkpt lat="51.5" lon="-0.1"><ele>25</ele></trkpt>
    <trkpt lat="51.51" lon="-0.11"><ele>30</ele></trkpt>
  </trkseg></trk>
</gpx>`),
  },
  {
    name: "second-route.gpx",
    mimeType: "application/gpx+xml",
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="mapper-e2e" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>Second route</name><trkseg>
    <trkpt lat="52.0" lon="-0.2"><ele>40</ele></trkpt>
    <trkpt lat="52.01" lon="-0.21"><ele>45</ele></trkpt>
  </trkseg></trk>
</gpx>`),
  },
];

const TCX_CONTENT = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities><Activity><Lap><Track>
    <Trackpoint><Position>
      <LatitudeDegrees>51.5</LatitudeDegrees>
      <LongitudeDegrees>-0.1</LongitudeDegrees>
    </Position><AltitudeMeters>25</AltitudeMeters></Trackpoint>
    <Trackpoint><Position>
      <LatitudeDegrees>51.51</LatitudeDegrees>
      <LongitudeDegrees>-0.11</LongitudeDegrees>
    </Position></Trackpoint>
  </Track></Lap></Activity></Activities>
</TrainingCenterDatabase>`;

const KML_CONTENT = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document><Placemark><name>Test route</name><LineString>
    <coordinates>-0.1,51.5,25 -0.11,51.51,30</coordinates>
  </LineString></Placemark></Document>
</kml>`;

const KML_FILES: TestFile[] = [
  {
    name: "sample-route.kml",
    mimeType: "application/vnd.google-earth.kml+xml",
    buffer: Buffer.from(KML_CONTENT),
  },
];

/** Two GPX files for single- and multi-track upload scenarios. */
export function gpxFiles(): TestFile[] {
  return [...GPX_FILES];
}

/** No synthetic FIT binary fixture is currently available. */
export function fitGzFiles(): TestFile[] {
  return [];
}

/** A gzip-compressed TCX fixture. */
export function tcxGzFiles(): TestFile[] {
  return [
    {
      name: "sample-activity.tcx.gz",
      mimeType: "application/gzip",
      buffer: gzipSync(Buffer.from(TCX_CONTENT)),
    },
  ];
}
/** A KML fixture. */
export function kmlFiles(): TestFile[] {
  return [...KML_FILES];
}

/** A gzip-compressed KML fixture. */
export function kmlGzFiles(): TestFile[] {
  return [
    {
      name: "sample-route-compressed.kml.gz",
      mimeType: "application/gzip",
      buffer: gzipSync(Buffer.from(KML_CONTENT)),
    },
  ];
}
