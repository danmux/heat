# The specification for the heat app

This is a list of requirements for the heat app.

This is a client side SPA where all storage should be in browser using modern features of chrome etc.

Units should be killowatts, degrees centigrade, all linear dimensions in mm, are and volume in m2, m3, pressure in kilo pascals (bar in brackets)

## The design conditions

The design conditions must be enterable by the user - the design indoor air temp, default 21 deg, and design outdoor temp, default -3.

## construction

The app should include a drag and drop floor plan editor - whith each room allowing the dimensions to be entered manually - including wall height. Windows and doors should be able to be dragged onto the plan.

Each room should be given a name, and a type - types can be kitchen, utility, bathroom or living, each type can have a different target ACH

The construction for each wall and door and window should be selected from a picker of 'constructions'. the constructions are specifically to assign a u value

The construction are thinkgs like solid brick single (standard default), solid brick double, stone, - solid constructions allow a specific thickness to be entered per wall, others will be fixed when there is a specific build up for instance brick cavity wall, or ty-mawr 100mm stud 100mm sheeps wool etc.

There should be a set of standard construction.

The floors and cielings should also alow construction pickers, and have their own set of standard pre-defined constructions.

There should be a construction editor that allows the build up to be entered layer by layer including the inside and outside surface factors.

The floor planner should allow multimple floors.

Cielings should allow the option to select if it is an external roof, and then be able to select the shape, fully sloped or sloped with 'knee' walls, or fully flat.

In the external roof case the roof construction should be able to be selected, and the types of insultion used, on the cieling or between rafters, between joists, both etc.

as the floor plans are added the app should automatically detect which walls are external, or which sections of wall, depending on whether there is a romm adjecent or above/below

There should be a room list table built up live during editing.

## heat loss

Given the areas of external walls floors and roofs and ACH - the heat loss in killowats per room can be calculated at design conditions. This should be shown on the floor plans, and in the room table.

Each room should estimate air changes per hour using the \(\leq 3.0 \text{ m}^3 / (\text{h}\cdot\text{m}^2)\) @ \(50 \text{ Pa}\) standard, so most rooms will only need around .5 ACH, and no more than 1 ACH -

A small graph of external temp vs heat loss would be nice to see.

## Emitters

A list of emitter type should be able to be entered.

There should be a number of standard emitters - default radiators, high output alluminium, underfloor heating circuit, the deltaT temp diff and power should be able to be entered per emitter type

Locations of existing emitters should be able to be added to the floorplan, locations of zones where new emitters can be added should be able to be indicated.

## Overall heat loss, and system design.

Given the overall heat loss, the estimated flow temp, flow/ return delta t, the primary mass flow flow rate can be calculated, and the mass flow rate for each room can be shown on the plan.

The emitter power output per room should be shown on the plan and in the room table, with any room whose power out is greater than the power in highlighted in red.

## Pipe layout/ presure drop / flow rated

Sections of pipe should be able to be drawn on the floorplan, and material and external diameter provided. individual fittings should not be noted on the plan - but a percentage factor to account for fixtures and bends should be allowed. There should be a way to represent pipes joining to other pipes via tees, there should be the ability to define a vertical section of pipe going from one floor to another.

Each run of pipes can be marked as a property as whether it represents both flow and return, or just flow (where more than one emitter is on a circuit)

A heat pump or boiler location should be able to be marked on the floor plan.

Pipework should be able to be explicity attached to each emitter and the heat pump or boiler.

YAML upload and download
