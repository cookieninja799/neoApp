# neoApp

A showpiece web app that turns each day's near-Earth objects into a 3D scene a curious visitor can enjoy and learn from.

## Language

**NEO**:
A near-Earth object: an asteroid or comet whose orbit brings it close to Earth's orbit. The app shows the ones NASA lists for a given day.
_Avoid_: Meteor, space rock (as a label in the UI)

**Today's NEOs**:
The **NEOs** with a **Close approach** on the current UTC calendar date. Every visitor sees the same set at the same moment.
_Avoid_: Daily feed, current NEOs

**Scene**:
The 3D picture of **Today's NEOs** around Earth. The data decides what is in it and how far apart things are, drawn in **true proportion** unless the page says its distances are compressed; its look is invented.
_Avoid_: Globe, orbital visualization, dashboard

**True proportion**:
The layout of the **Scene** where distances and sizes keep their real ratios, other than the markers' **pixel floor**.
_Avoid_: To scale, real scale

**Compressed view**:
The named layout of the **Scene** that pulls far distances in so everything fits one screen, labeled as compressed wherever it appears.
_Avoid_: Simplified view, schematic

**Track**:
The one camera path through the **Scene**, from Earth out to **Today's NEOs**, travelled by scroll, pinch, keys or on its own.
_Avoid_: Tour, rail, flythrough

**Stop**:
A named place on the **Track**, such as Earth, the Moon's orbit or all of **Today's NEOs**.
_Avoid_: Waypoint, scene, screen

**Light travel time**:
How long light takes to cross a distance, such as a **Miss distance**.
_Avoid_: Light delay, signal time

**Pixel floor**:
The smallest size a marker is drawn at, so a **NEO** too small to see still can be seen and tapped.
_Avoid_: Minimum size, hit size

**Close approach**:
The moment a **NEO** passes nearest to Earth on a given pass, described by its **Miss distance** and speed.
_Avoid_: Flyby (as a data term), near miss

**Miss distance**:
How far a **NEO** is from Earth at its **Close approach**.
_Avoid_: Distance from Earth, closeness

**Potentially hazardous**:
NASA's classification of a **NEO** whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term, not a danger on the day shown.
_Avoid_: Dangerous, threat, hazardous (on its own)
