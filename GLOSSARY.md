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
The 3D picture of **Today's NEOs** around Earth. The data decides what is in it; its look and its compressed distances are invented.
_Avoid_: Globe, orbital visualization, dashboard

**Close approach**:
The moment a **NEO** passes nearest to Earth on a given pass, described by its **Miss distance** and speed.
_Avoid_: Flyby (as a data term), near miss

**Miss distance**:
How far a **NEO** is from Earth at its **Close approach**.
_Avoid_: Distance from Earth, closeness

**Potentially hazardous**:
NASA's classification of a **NEO** whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term, not a danger on the day shown.
_Avoid_: Dangerous, threat, hazardous (on its own)
