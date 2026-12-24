/* Replicity website content. Edit from admin.html (the dashboard), not by hand. */
window.RP_CONTENT = {
  "version": 3,
  "visible": {
    "strip": true,
    "services": true,
    "approach": true,
    "about": true,
    "team": true,
    "staff": false,
    "vision": true,
    "mission": true,
    "careers": true,
    "cities": true,
    "stats": true,
    "projects": true,
    "reviews": false,
    "faq": true,
    "cta": true
  },
  "site": {
    "name": "Replicity",
    "tagline": "Traffic · Simulation · Analytics",
    "established": "2022",
    "showEstablished": false,
    "domain": "",
    "metaTitle": "Traffic Simulation & Transport Modelling, India | Replicity",
    "metaDescription": "Calibrated traffic simulation and transport modelling for Indian cities: corridor and junction studies, signal design, traffic surveys and road safety audits.",
    "keywords": "traffic simulation India, transport modelling consultant, microsimulation, Aimsun Next, junction capacity analysis, junction design, signal timing, OD matrix calibration, traffic impact assessment, road safety audit IRC SP 88, public transport planning, BRT, pedestrian analysis, traffic survey company India, crowd management Kumbh 2027, Simhastha 2028 mobility, traffic consultant Chhatrapati Sambhajinagar, Maharashtra",
    "ogImage": "files/media/og-image.png",
    "updated": "December 2026",
    "googleVerification": ""
  },
  "theme": {
    "navy": "#0E2033",
    "accent": "#E8962D",
    "bgAnimation": true,
    "bgIntensity": 55,
    "motion": true,
    "cursorGlow": true,
    "grain": true,
    "heroVideo": ""
  },
  "brand": {
    "name": "Replicity",
    "tagline": "Traffic · Simulation · Analytics",
    "logo": "",
    "logoHeight": 30,
    "logoVariant": "grid",
    "logoBg": "transparent"
  },
  "sections": [
    {
      "id": "hero",
      "label": "Home",
      "show": true,
      "nav": false
    },
    {
      "id": "ticker",
      "label": "Capability ticker",
      "show": true,
      "nav": false
    },
    {
      "id": "stats",
      "label": "Numbers",
      "show": true,
      "nav": false
    },
    {
      "id": "services",
      "label": "Services",
      "show": true,
      "nav": true
    },
    {
      "id": "method",
      "label": "Method",
      "show": true,
      "nav": true
    },
    {
      "id": "work",
      "label": "Projects",
      "show": true,
      "nav": true
    },
    {
      "id": "products",
      "label": "Products",
      "show": true,
      "nav": true
    },
    {
      "id": "sectors",
      "label": "Who we serve",
      "show": true,
      "nav": false
    },
    {
      "id": "team",
      "label": "Team",
      "show": true,
      "nav": true
    },
    {
      "id": "advisory",
      "label": "Advisory",
      "show": true,
      "nav": true
    },
    {
      "id": "voices",
      "label": "Client voices",
      "show": false,
      "nav": false
    },
    {
      "id": "faq",
      "label": "FAQ",
      "show": true,
      "nav": false
    },
    {
      "id": "contact",
      "label": "Contact",
      "show": true,
      "nav": false
    }
  ],
  "hero": {
    "eyebrow": "Traffic simulation & transport modelling · India",
    "badge": "Chhatrapati Sambhajinagar, India",
    "headlineLine1": "Traffic decisions,",
    "headlineLine2": "tested before",
    "line1": "Traffic decisions,",
    "line2": "tested before",
    "line3": "they are built.",
    "highlight": "tested",
    "highlightWord": "tested",
    "lead": "Replicity builds calibrated micro, meso and macro traffic models of Indian roads, so authorities and consultants can see queues, saturation and route shifts before construction begins.",
    "ctaPrimary": "Discuss a project",
    "ctaSecondary": "See how we model",
    "hud": true,
    "hudCaption": "Background: a live signalised-grid microsimulation running in your browser. IDM car-following, mixed Indian fleet, fixed-time green wave.",
    "stats": [
      {
        "value": "3",
        "suffix": "",
        "label": "Model scales"
      },
      {
        "value": "96",
        "suffix": "",
        "label": "Zones"
      },
      {
        "value": "30",
        "suffix": "/30",
        "label": "Travel-time paths"
      }
    ]
  },
  "strip": [
    "Microsimulation",
    "Mesoscopic DTA",
    "Static / macro assignment",
    "Aimsun Next workflows",
    "OD matrix estimation",
    "Signal timing & green waves",
    "Queue & spillback analysis",
    "Saturation flow surveys",
    "IRC:106 · IRC:65 · IRC:93",
    "Indo-HCM 2017",
    "Crowd & event mobility",
    "GEH · RMSE · travel-time validation",
    "Junction design & swept paths",
    "Bus & BRT planning",
    "Road safety audits · IRC:SP:88",
    "Traffic surveys & video analytics"
  ],
  "ticker": {
    "items": [
      "Microsimulation",
      "Mesoscopic DTA",
      "Static / macro assignment",
      "Aimsun Next workflows",
      "OD matrix estimation",
      "Signal timing & green waves",
      "Queue & spillback analysis",
      "Saturation flow surveys",
      "IRC:106 · IRC:65 · IRC:93",
      "Indo-HCM 2017",
      "Crowd & event mobility",
      "GEH · RMSE · travel-time validation",
      "Junction design & swept paths",
      "Bus & BRT planning",
      "Road safety audits · IRC:SP:88",
      "Traffic surveys & video analytics"
    ]
  },
  "stats": {
    "eyebrow": "Our standard",
    "heading": "Every model is calibrated against observed traffic.",
    "items": [],
    "intro": "Modelled counts, travel times and queues are compared with field measurements, and each parameter change is logged so a reviewer can check the result."
  },
  "services": {
    "eyebrow": "Services",
    "heading": "The right model for each traffic question.",
    "intro": "A signal plan, a flyover, a bus network and a pilgrimage surge need different tools. We collect the data, pick the model scale that answers the question, calibrate it until it holds up at review, and carry it through to design.",
    "items": [
      {
        "code": "01",
        "number": "01",
        "icon": "micro",
        "art": "flow",
        "artImage": "",
        "core": true,
        "tag": "MICRO",
        "title": "Microsimulation",
        "short": "Vehicle-by-vehicle models of junctions and corridors.",
        "detail": "Car-following, lane-changing and gap acceptance tuned to Indian mixed traffic, including two-wheeler filtering and non-lane-based movement. Outputs are queue length, delay and LOS per approach, plus 2D/3D video your stakeholders can follow.",
        "bullets": [
          "Calibrated driver behaviour",
          "Queue, delay and LOS per approach",
          "2D / 3D video for review meetings",
          "Stress tests from base to +30% demand"
        ]
      },
      {
        "code": "02",
        "number": "02",
        "icon": "meso",
        "art": "flow",
        "artImage": "",
        "core": true,
        "tag": "MESO",
        "title": "Mesoscopic & dynamic assignment",
        "short": "Network-wide time-dependent routing for diversions and phasing.",
        "detail": "Dynamic traffic assignment for road closures, metro and flyover construction phasing, and incident diversions. Platoons move through the network minute by minute, so you see where rerouted traffic lands and when.",
        "bullets": [
          "Construction-phase diversions",
          "Dynamic user equilibrium",
          "Time-dependent path flows",
          "Network-wide delay maps"
        ]
      },
      {
        "code": "03",
        "number": "03",
        "icon": "macro",
        "art": "data",
        "artImage": "",
        "core": true,
        "tag": "MACRO",
        "title": "Strategic / macro modelling",
        "short": "Zone systems, OD demand and static equilibrium for whole cities.",
        "detail": "City and regional models with multi-modal OD matrices, static user-equilibrium assignment, select-link analysis and V/C mapping. Used for corridor forecasts, bypass and ring-road justification, and to feed detailed micro models with defensible demand.",
        "bullets": [
          "Zone system & network coding",
          "Multi-modal OD matrices",
          "Select-link & V/C maps",
          "Horizon-year forecasts"
        ]
      },
      {
        "code": "04",
        "number": "04",
        "icon": "od",
        "art": "data",
        "artImage": "",
        "core": false,
        "tag": "CALIBRATION",
        "title": "OD calibration & validation",
        "short": "Demand matched to counts, travel times and congestion patterns.",
        "detail": "OD matrices from roadside interviews, ANPR, counts and GPS travel times, adjusted until the model reproduces what the street shows. Reported transparently: GEH per count, R², travel-time subpaths, and a log of every change made.",
        "bullets": [
          "Matrix estimation from counts",
          "GEH and R² per count site",
          "Travel-time subpaths",
          "Full change log"
        ]
      },
      {
        "code": "05",
        "number": "05",
        "icon": "junction",
        "art": "signal",
        "artImage": "",
        "core": false,
        "tag": "CAPACITY",
        "title": "Junction & corridor capacity",
        "short": "Saturation flow, PCU-based capacity, rotary and weaving checks.",
        "detail": "Capacity from measured saturation headways, not textbook defaults. PCU-based analysis to IRC:106 and Indo-HCM, rotary entry and weaving capacity to IRC:65, and corridor bottleneck diagnosis down to the lane that fails first.",
        "bullets": [
          "Measured saturation flow",
          "IRC:106 / Indo-HCM PCU",
          "Rotary weaving to IRC:65",
          "Bottleneck diagnosis"
        ]
      },
      {
        "code": "06",
        "number": "06",
        "icon": "signal",
        "art": "signal",
        "artImage": "",
        "core": false,
        "tag": "SIGNALS",
        "title": "Signal timing & coordination",
        "short": "Cycle, splits, offsets and pedestrian clearance that work in practice.",
        "detail": "Webster and HCM-based cycle design checked in simulation, phase sequences with pedestrian clearance, and offset optimisation for green waves along arterials. Tested against real arrival patterns before field deployment.",
        "bullets": [
          "Cycle and phase design",
          "Pedestrian clearance",
          "Green-wave offsets",
          "Before / after evaluation"
        ]
      },
      {
        "code": "07",
        "number": "07",
        "icon": "design",
        "art": "signal",
        "artImage": "",
        "core": false,
        "tag": "DESIGN",
        "title": "Junction & geometric design",
        "short": "Geometric junction design, channelisation, civil drawings and corridor layouts.",
        "detail": "Concept to construction-ready drawing sets for junctions and corridors. Geometry to IRC:86 and IRC:SP:41, signals to IRC:93, channelising islands, turning radii checked with vehicle swept paths, pedestrian crossings and refuges, and coordinated corridor layouts. Every option is tested in simulation before it is drawn up.",
        "bullets": [
          "Geometric design & channelisation",
          "Swept-path analysis",
          "Crossings & pedestrian refuges",
          "Construction-ready drawings"
        ]
      },
      {
        "code": "08",
        "number": "08",
        "icon": "tia",
        "art": "data",
        "artImage": "",
        "core": false,
        "tag": "IMPACT",
        "title": "Traffic impact assessment & simulation",
        "short": "Forecast flows, congestion and development impact, with mitigation that clears review.",
        "detail": "Calibrated simulation to forecast the traffic impact of a proposed development: hospitals, malls, townships, logistics parks and institutions. Trip generation, distribution and assignment, base and horizon-year scenarios, capacity and level of service, access and circulation design, and mitigation tested so the numbers hold up at review.",
        "bullets": [
          "Trip generation & assignment",
          "Base and horizon scenarios",
          "Capacity & LOS",
          "Mitigation testing"
        ]
      },
      {
        "code": "09",
        "number": "09",
        "icon": "transit",
        "art": "transit",
        "artImage": "",
        "core": false,
        "tag": "TRANSIT",
        "title": "Public transport planning",
        "short": "Bus route rationalisation, BRT corridors, depot planning and IPT integration.",
        "detail": "Network and service planning for city bus systems and BRT corridors: route rationalisation from boarding and alighting data, headway and fleet sizing, depot and terminal planning, stop spacing and accessibility, and integration with autos, e-rickshaws and other intermediate public transport. Bus priority and stop designs are tested in simulation against the general traffic they share the road with.",
        "bullets": [
          "Route rationalisation",
          "Headway & fleet sizing",
          "Depot & terminal planning",
          "IPT integration & bus priority"
        ]
      },
      {
        "code": "10",
        "number": "10",
        "icon": "ped",
        "art": "ped",
        "artImage": "",
        "core": false,
        "tag": "PEDESTRIANS",
        "title": "Pedestrian impact & analysis",
        "short": "Walkability audits, footpath capacity and crossing demand.",
        "detail": "Pedestrian counts, desire-line mapping, footpath level of service, crossing demand and delay, and universal-accessibility review. Pedestrian phases are modelled with the traffic they share the junction with, and the recommendations put people on the cross-section rather than treating them as an afterthought.",
        "bullets": [
          "Pedestrian counts & desire lines",
          "Footpath LOS",
          "Crossing demand & delay",
          "Accessibility review"
        ]
      },
      {
        "code": "11",
        "number": "11",
        "icon": "crowd",
        "art": "ped",
        "artImage": "",
        "core": false,
        "tag": "CROWDS",
        "title": "Crowd & event mobility",
        "short": "Pedestrian densities, holding areas and shuttle corridors at mass scale.",
        "detail": "Multi-day mobility plans for pilgrimages, melas, rallies and stadium events: pedestrian density by zone and hour, holding-area release logic, parking-to-ghat shuttles, and emergency egress, sized against critical density thresholds.",
        "bullets": [
          "Density by zone and hour",
          "Holding-area staging",
          "Shuttle and parking plans",
          "Emergency egress checks"
        ]
      },
      {
        "code": "12",
        "number": "12",
        "icon": "safety",
        "art": "safety",
        "artImage": "",
        "core": false,
        "tag": "SAFETY",
        "title": "Road safety audit",
        "short": "IRC:SP:88 audits at design, pre-opening and in-service stages.",
        "detail": "Audits of corridors and junctions against IRC:SP:88 and MoRTH guidance at design, pre-opening and in-service stages. Deliverables include a risk register with severity ranking, photographic evidence, chainage-referenced findings, cost-of-fix estimates and a prioritised remediation plan, backed where useful by simulated conflict analysis (time-to-collision, post-encroachment time).",
        "bullets": [
          "Design, pre-opening & in-service",
          "Risk register & severity ranking",
          "Cost-of-fix estimates",
          "Simulated conflict analysis"
        ]
      },
      {
        "code": "13",
        "number": "13",
        "icon": "survey",
        "art": "data",
        "artImage": "",
        "core": false,
        "tag": "SURVEYS",
        "title": "Traffic surveys & data collection",
        "short": "Manual and automatic counts, OD studies, speed-delay, parking and video analytics.",
        "detail": "Field data anywhere in India: classified volume and turning-movement counts, origin–destination and roadside-interview surveys, speed-and-delay runs, queue lengths and saturation headways, parking accumulation and duration, pedestrian counts, and video analytics. Every dataset is geo-tagged, time-stamped and delivered raw alongside the summary, so you can reuse it.",
        "bullets": [
          "Classified & turning counts",
          "OD & roadside interviews",
          "Speed-delay & queue surveys",
          "Parking & video analytics"
        ]
      }
    ]
  },
  "approach": [
    {
      "number": "01",
      "title": "Scope & KPIs",
      "body": "Study area, peak periods, zone system and the decision the model must support. Agreed before anything is coded.",
      "items": [
        "Peak hour · study cordon · KPIs"
      ]
    },
    {
      "number": "02",
      "title": "Field data",
      "body": "Classified turning counts, queue lengths, saturation headways, travel-time runs and drone or CCTV video.",
      "items": [
        "TMC · queue · headway · TT"
      ]
    },
    {
      "number": "03",
      "title": "Network coding",
      "body": "Lane-level geometry, signal plans, turn bans, lane use, medians and U-turns, PCU equivalents for the local fleet mix.",
      "items": [
        "Lane-level geometry"
      ]
    },
    {
      "number": "04",
      "title": "Calibration",
      "body": "Driver behaviour and OD demand adjusted until modelled counts match observed ones, across replications, not one lucky seed.",
      "items": [
        "Target GEH < 5 on ≥ 85% of counts"
      ]
    },
    {
      "number": "05",
      "title": "Validation",
      "body": "Checked on data not used in calibration: travel-time subpaths, queue lengths and observed congestion patterns.",
      "items": [
        "Independent TT + queue checks"
      ]
    },
    {
      "number": "06",
      "title": "Scenarios & decision",
      "body": "Do-minimum against options, demand stress tests, and outputs authorities read: maps, LOS tables and narrated video.",
      "items": [
        "Options · stress test · video"
      ]
    }
  ],
  "method": {
    "eyebrow": "Method",
    "heading": "From field counts to a model that stands up to review.",
    "intro": "Every engagement follows the same six steps. Each one leaves a record, so a reviewer can trace any number back to the street.",
    "steps": [
      {
        "title": "Scope & KPIs",
        "body": "Study area, peak periods, zone system and the decision the model must support. Agreed before anything is coded.",
        "metric": "Peak hour · study cordon · KPIs"
      },
      {
        "title": "Field data",
        "body": "Classified turning counts, queue lengths, saturation headways, travel-time runs and drone or CCTV video.",
        "metric": "TMC · queue · headway · TT"
      },
      {
        "title": "Network coding",
        "body": "Lane-level geometry, signal plans, turn bans, lane use, medians and U-turns, PCU equivalents for the local fleet mix.",
        "metric": "Lane-level geometry"
      },
      {
        "title": "Calibration",
        "body": "Driver behaviour and OD demand adjusted until modelled counts match observed ones, across replications, not one lucky seed.",
        "metric": "Target GEH < 5 on ≥ 85% of counts"
      },
      {
        "title": "Validation",
        "body": "Checked on data not used in calibration: travel-time subpaths, queue lengths and observed congestion patterns.",
        "metric": "Independent TT + queue checks"
      },
      {
        "title": "Scenarios & decision",
        "body": "Do-minimum against options, demand stress tests, and outputs authorities read: maps, LOS tables and narrated video.",
        "metric": "Options · stress test · video"
      }
    ]
  },
  "about": {
    "heading": "Models that are checked against the street, not just drawn.",
    "body": "Replicity builds calibrated micro, meso and macro traffic models of Indian roads, so authorities and consultants can see queue spillback, saturation and route shift before a single barricade moves.",
    "vision": "Indian streets and mass-event corridors where every movement is designed from measured data.",
    "mission": "Deliver calibrated simulations and clear mobility insights that reviewers can build from and defend.",
    "points": [
      {
        "key": "01",
        "title": "Model scales",
        "value": "Micro, meso and macro"
      },
      {
        "key": "02",
        "title": "Validation",
        "value": "30/30 travel-time paths · 10× replications"
      },
      {
        "key": "03",
        "title": "Headquarters",
        "value": "Chhatrapati Sambhajinagar, Maharashtra"
      }
    ]
  },
  "cities": [
    {
      "name": "Bhopal",
      "state": "Madhya Pradesh",
      "note": "City-wide macroscopic OD model (30 subpaths) & Western Bypass microsimulation.",
      "projects": "2",
      "photo": "",
      "video": "",
      "lat": 23.26,
      "lng": 77.41,
      "custom": false
    },
    {
      "name": "Lucknow",
      "state": "Uttar Pradesh",
      "note": "28 km Green Corridor traffic simulation study.",
      "projects": "1",
      "photo": "",
      "video": "",
      "lat": 26.85,
      "lng": 80.95,
      "custom": false
    },
    {
      "name": "Ujjain",
      "state": "Madhya Pradesh",
      "note": "Hari Phatak Bridge circulation plan & elevated corridor alignment simulation.",
      "projects": "2",
      "photo": "",
      "video": "",
      "lat": 23.18,
      "lng": 75.79,
      "custom": false
    },
    {
      "name": "New Delhi",
      "state": "Delhi",
      "note": "Outer Ring Road corridor improvement & IIT Delhi intersection modelling.",
      "projects": "2",
      "photo": "",
      "video": "",
      "lat": 28.61,
      "lng": 77.21,
      "custom": false
    },
    {
      "name": "Jabalpur",
      "state": "Madhya Pradesh",
      "note": "Flyover feasibility assessment & IRC road safety audit.",
      "projects": "1",
      "photo": "",
      "video": "",
      "lat": 23.18,
      "lng": 79.99,
      "custom": false
    },
    {
      "name": "Chhatrapati Sambhajinagar",
      "state": "Maharashtra",
      "note": "Replicity studio headquarters & regional mobility studies.",
      "projects": "1",
      "photo": "",
      "video": "",
      "lat": 19.88,
      "lng": 75.34,
      "custom": false
    }
  ],
  "projects": [
    {
      "title": "Bhopal City-Wide Macroscopic Traffic Model",
      "location": "Bhopal, Madhya Pradesh",
      "year": "2026–Present",
      "description": "Developing a city-wide macroscopic model using TomTom origin–destination demand. Static assignment calibrated on 30 subpaths against Google Maps travel times, with congested junction validation and testing of new North–South connectivity alignments.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Green Corridor Traffic Simulation Study",
      "location": "Lucknow, Uttar Pradesh",
      "year": "2026–Present",
      "description": "Building an integrated 28 km microsimulation model, covering a 14 km operational stretch for calibration and validation and extending to a further 14 km under-construction stretch.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Traffic Circulation Plan — Hari Phatak Bridge",
      "location": "Ujjain, Madhya Pradesh",
      "year": "2026–Present",
      "description": "Simulating the bridge and proposed connecting roads, comparing existing and proposed layouts, stress-testing network performance and identifying bottlenecks.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Proposed 4-Lane Western Bhopal Bypass",
      "location": "Bhopal, Madhya Pradesh",
      "year": "Jul–Sep 2026",
      "description": "Microsimulated two trumpet interchanges on the 35.6 km bypass and developed peak-hour O/D demand using traffic counts and TomTom O/D shares. Stress-tested demand up to +150%; the trumpet-loop U-turn became a critical bottleneck beyond +125%.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Flyover Feasibility Assessment & Road Safety Audit",
      "location": "Jabalpur and Rewa, Madhya Pradesh",
      "year": "Apr–Aug 2026",
      "description": "Led safety assessment of three proposed flyover corridors using IRC guidelines and the URSA Toolkit. Calibrated microsimulation models and tested 15+ scenarios to compare operational performance and safety.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Ujjain Elevated Corridor Traffic Simulation",
      "location": "Ujjain, Madhya Pradesh",
      "year": "Feb–Mar 2026",
      "description": "Simulated the existing network and four alternative alignments. The existing network reached gridlock at 115% demand, while the recommended option sustained demand up to 220%.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Olof Palme Marg — Outer Ring Road Improvement",
      "location": "New Delhi",
      "year": "Mar–May 2025",
      "description": "Modelled a 2.8 km Outer Ring Road corridor and validated it with GEH 4.3 and travel-time error below 15%. Lane closures increased travel time by 127%; bus bays reduced delay by 8% and improved speeds by 4%.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Signalised Intersection Traffic Modelling",
      "location": "IIT Delhi, New Delhi",
      "year": "Apr 2024–May 2025",
      "description": "Simulated a four-leg intersection at the IIT Delhi Flyover in VISSIM with heterogeneous traffic calibrated for Indian conditions. Evaluated average travel time, vehicle delay and queue lengths for each movement.",
      "photo": "",
      "video": ""
    },
    {
      "title": "Trajectory-Based Traffic Safety & Vehicle Performance",
      "location": "India",
      "year": "Sep–Nov 2024",
      "description": "Analysed 3,598 vehicle trajectories to evaluate speed compliance and acceleration profiles across seven vehicle types. Buses were identified as the most erratic vehicle category.",
      "photo": "",
      "video": ""
    }
  ],
  "work": {
    "eyebrow": "Projects led by our Founder",
    "heading": "Traffic systems, tested against real-world conditions.",
    "intro": "Selected traffic simulation, modelling and road-safety projects spanning city networks, corridors and critical junctions.",
    "items": [
      {
        "title": "Bhopal City-Wide Macroscopic Traffic Model",
        "place": "Bhopal, Madhya Pradesh",
        "year": "2026–Present",
        "kind": "Macro · Aimsun · OD demand calibration",
        "summary": "Developing a city-wide macroscopic model using TomTom origin–destination demand. Static assignment calibrated on 30 subpaths against Google Maps travel times, with congested junction validation and testing of new North–South connectivity alignments.",
        "metrics": [
          "30 subpaths calibrated",
          "TomTom O/D demand",
          "North–South connectivity"
        ]
      },
      {
        "title": "Green Corridor Traffic Simulation Study",
        "place": "Lucknow, Uttar Pradesh",
        "year": "2026–Present",
        "kind": "Micro · Corridor simulation",
        "summary": "Building an integrated 28 km microsimulation model, covering a 14 km operational stretch for calibration and validation and extending to a further 14 km under-construction stretch.",
        "metrics": [
          "28 km integrated model",
          "14 km operational stretch",
          "Calibration & validation"
        ]
      },
      {
        "title": "Traffic Circulation Plan — Hari Phatak Bridge",
        "place": "Ujjain, Madhya Pradesh",
        "year": "2026–Present",
        "kind": "Micro · Network alternatives",
        "summary": "Simulating the bridge and proposed connecting roads, comparing existing and proposed layouts, stress-testing network performance and identifying bottlenecks.",
        "metrics": [
          "Existing vs proposed layouts",
          "Bridge & connecting roads",
          "Bottleneck assessment"
        ]
      },
      {
        "title": "Proposed 4-Lane Western Bhopal Bypass",
        "place": "Bhopal, Madhya Pradesh",
        "year": "Jul–Sep 2026",
        "kind": "Micro · Interchange stress testing",
        "summary": "Microsimulated two trumpet interchanges on the 35.6 km bypass and developed peak-hour O/D demand using traffic counts and TomTom O/D shares. Stress-tested demand up to +150%; the trumpet-loop U-turn became a critical bottleneck beyond +125%.",
        "metrics": [
          "35.6 km bypass",
          "Demand stress-tested to +150%",
          "Bottleneck beyond +125%"
        ]
      },
      {
        "title": "Flyover Feasibility Assessment & Road Safety Audit",
        "place": "Jabalpur and Rewa, Madhya Pradesh",
        "year": "Apr–Aug 2026",
        "kind": "Road safety · Micro simulation",
        "summary": "Led safety assessment of three proposed flyover corridors using IRC guidelines and the URSA Toolkit. Calibrated microsimulation models and tested 15+ scenarios to compare operational performance and safety.",
        "metrics": [
          "3 flyover corridors",
          "8 audited locations rated Poor",
          "15+ scenarios tested"
        ]
      },
      {
        "title": "Ujjain Elevated Corridor Traffic Simulation",
        "place": "Ujjain, Madhya Pradesh",
        "year": "Feb–Mar 2026",
        "kind": "Micro · Alignment evaluation",
        "summary": "Simulated the existing network and four alternative alignments. The existing network reached gridlock at 115% demand, while the recommended option sustained demand up to 220%.",
        "metrics": [
          "4 alternative alignments",
          "Gridlock at 115% demand",
          "Recommended option: 220%"
        ]
      },
      {
        "title": "Olof Palme Marg — Outer Ring Road Improvement",
        "place": "New Delhi",
        "year": "Mar–May 2025",
        "kind": "Aimsun · Corridor improvement",
        "summary": "Modelled a 2.8 km Outer Ring Road corridor and validated it with GEH 4.3 and travel-time error below 15%. Lane closures increased travel time by 127%; bus bays reduced delay by 8% and improved speeds by 4%.",
        "metrics": [
          "2.8 km corridor",
          "GEH 4.3",
          "Bus bays: 8% lower delay"
        ]
      },
      {
        "title": "Signalised Intersection Traffic Modelling",
        "place": "IIT Delhi, New Delhi",
        "year": "Apr 2024–May 2025",
        "kind": "VISSIM · Intersection modelling",
        "summary": "Simulated a four-leg intersection at the IIT Delhi Flyover in VISSIM with heterogeneous traffic calibrated for Indian conditions. Evaluated average travel time, vehicle delay and queue lengths for each movement.",
        "metrics": [
          "4-leg intersection",
          "Heterogeneous traffic",
          "Travel time · delay · queues"
        ]
      },
      {
        "title": "Trajectory-Based Traffic Safety & Vehicle Performance",
        "place": "India",
        "year": "Sep–Nov 2024",
        "kind": "Traffic safety · Data analytics",
        "summary": "Analysed 3,598 vehicle trajectories to evaluate speed compliance and acceleration profiles across seven vehicle types. Buses were identified as the most erratic vehicle category.",
        "metrics": [
          "3,598 trajectories",
          "7 vehicle types",
          "74% speed compliance"
        ]
      }
    ]
  },
  "products": {
    "eyebrow": "Products",
    "heading": "Software built for Indian traffic conditions.",
    "intro": "Alongside consulting, we are building software for Indian traffic conditions. Both products are under development.",
    "items": [
      {
        "name": "Replicity Traffic Studio",
        "kind": "Simulation platform",
        "status": "Under development",
        "body": "A desktop simulation platform with micro, meso and static engines, lane-level network editing, roundabouts and median U-turns, mixed-fleet Indian driver behaviours, and import and export of .ang models.",
        "bullets": [
          "Micro, meso and static engines",
          "Lane-level editing",
          "Indian mixed-fleet behaviour",
          ".ang import and export"
        ],
        "image": "",
        "link": ""
      },
      {
        "name": "Replicity Argus",
        "kind": "Congestion intelligence",
        "status": "Under development",
        "body": "Turns repeated observations of city congestion into a time-lapse and a ranked list of congested links, each joined to its road, junctions, land use and nearby places, with a plain-language assistant for questions.",
        "bullets": [
          "Congestion time-lapse",
          "Ranked congested links",
          "Land use around each link",
          "Ask-in-plain-language assistant"
        ],
        "image": "",
        "link": ""
      }
    ]
  },
  "sectors": {
    "eyebrow": "Who we work with",
    "heading": "For the agencies that plan, build and run roads.",
    "items": [
      {
        "title": "Highway authorities",
        "body": "Interchanges, toll plazas, service roads and construction diversions on national and state highways."
      },
      {
        "title": "Metro & transit agencies",
        "body": "Station access, feeder buses, and road capacity during and after construction."
      },
      {
        "title": "Smart-city command centres",
        "body": "Models and dashboards that turn ICCC camera and signal data into decisions."
      },
      {
        "title": "Event & pilgrimage administrations",
        "body": "Crowd and vehicle plans for melas, Kumbh, festivals and stadium events."
      },
      {
        "title": "Municipal corporations & traffic police",
        "body": "Junction redesigns, signal retiming, one-way schemes and parking policy tested before the trial week."
      },
      {
        "title": "Engineering consultancies",
        "body": "Specialist modelling as a sub-consultant inside DPR, feasibility and TIA teams."
      },
      {
        "title": "Real-estate & infrastructure developers",
        "body": "Traffic impact assessments, access design and approvals for townships, malls, hospitals and logistics parks."
      }
    ]
  },
  "team": {
    "eyebrow": "Our team",
    "heading": "The people behind the models.",
    "intro": "",
    "members": [
      {
        "name": "Kushal Khivansara",
        "role": "Founder & Director",
        "credential": "Replicity",
        "bio": "",
        "photo": "files/media/team-1.webp",
        "video": "",
        "linkedin": "https://www.linkedin.com/in/kushal-khivansara"
      },
      {
        "name": "Sagar Piwal",
        "role": "Traffic Modeller",
        "credential": "Replicity",
        "bio": "",
        "photo": "files/media/team-2.webp",
        "video": "",
        "linkedin": ""
      },
      {
        "name": "Tejas Bagal",
        "role": "AI & Data Science",
        "credential": "Replicity",
        "bio": "",
        "photo": "files/media/team-3.webp",
        "video": "",
        "linkedin": "https://www.linkedin.com/in/tejas-bagal/"
      },
      {
        "name": "Vijay Nagargoje",
        "role": "AI & Data Science",
        "credential": "Replicity",
        "bio": "",
        "photo": "files/media/vijay-nagargoje-profile.webp",
        "video": "",
        "linkedin": "https://www.linkedin.com/in/vijay-nagargoje/"
      },
      {
        "name": "Tanaji Bodadkar",
        "role": "AI & Transportation Modelling Intern ",
        "credential": "Replicity",
        "bio": "",
        "photo": "files/media/tanaji-bodadkar-profile.webp",
        "linkedin": "https://www.linkedin.com/in/tanaji-bodadkar-3b96222a0/"
      }
    ],
    "supportTitle": "",
    "supportText": ""
  },
  "staff": [],
  "advisors": [
    {
      "name": "IIT Delhi Advisory Group",
      "role": "Technical & advisory support",
      "credential": "IIT Delhi",
      "bio": "Traffic engineering · microsimulation · city-scale modelling · road safety · AI & data science",
      "photo": "",
      "video": ""
    }
  ],
  "reviews": [],
  "voices": {
    "eyebrow": "Client voices",
    "heading": "What reviewers and clients say.",
    "items": []
  },
  "faqs": [
    {
      "q": "Which software do you use?",
      "a": "Aimsun Next for most micro, meso and macro work, plus our own tools for Indian mixed traffic and congestion analysis. You receive the model files, not only the report."
    },
    {
      "q": "How long does a study take?",
      "a": "A single-junction micro study typically takes 2 to 3 weeks after data is available. A corridor of several junctions takes 4 to 6 weeks. City-scale models and event plans are scoped individually."
    },
    {
      "q": "What data do you need from us?",
      "a": "Drawings or a survey of the existing geometry, signal timings, any existing counts or OD data, and the options you want tested. If counts do not exist, we organise classified turning-movement and travel-time surveys."
    },
    {
      "q": "Can you collect traffic data for us?",
      "a": "Yes. Classified and turning-movement counts, OD and roadside-interview surveys, speed and delay runs, queue and saturation-flow surveys, parking, pedestrian counts and video analytics, anywhere in India. Raw data is delivered with the summary."
    },
    {
      "q": "Do you also prepare designs and drawings?",
      "a": "Yes. Junction and corridor improvements are taken from the tested model to geometric design, channelisation and signal drawings, with swept-path checks, so the design that was simulated is the design that gets built."
    },
    {
      "q": "How do you prove the model is right?",
      "a": "Calibration and validation are reported separately. Counts are matched to GEH and R² targets; travel times and queues are checked on data not used for calibration; every parameter change is logged."
    },
    {
      "q": "Can you work as a sub-consultant?",
      "a": "Yes. Much of our work sits inside DPR, feasibility and traffic impact teams led by larger engineering consultancies."
    },
    {
      "q": "Do you work outside Maharashtra?",
      "a": "Yes. Recent models cover cities in Madhya Pradesh and Uttar Pradesh. Field surveys are organised locally; modelling is done from our studio."
    }
  ],
  "faq": {
    "eyebrow": "FAQ",
    "heading": "Questions we are asked before most projects.",
    "items": [
      {
        "q": "Which software do you use?",
        "a": "Aimsun Next for most micro, meso and macro work, plus our own tools for Indian mixed traffic and congestion analysis. You receive the model files, not only the report."
      },
      {
        "q": "How long does a study take?",
        "a": "A single-junction micro study typically takes 2 to 3 weeks after data is available. A corridor of several junctions takes 4 to 6 weeks. City-scale models and event plans are scoped individually."
      },
      {
        "q": "What data do you need from us?",
        "a": "Drawings or a survey of the existing geometry, signal timings, any existing counts or OD data, and the options you want tested. If counts do not exist, we organise classified turning-movement and travel-time surveys."
      },
      {
        "q": "Can you collect traffic data for us?",
        "a": "Yes. Classified and turning-movement counts, OD and roadside-interview surveys, speed and delay runs, queue and saturation-flow surveys, parking, pedestrian counts and video analytics, anywhere in India. Raw data is delivered with the summary."
      },
      {
        "q": "Do you also prepare designs and drawings?",
        "a": "Yes. Junction and corridor improvements are taken from the tested model to geometric design, channelisation and signal drawings, with swept-path checks, so the design that was simulated is the design that gets built."
      },
      {
        "q": "How do you prove the model is right?",
        "a": "Calibration and validation are reported separately. Counts are matched to GEH and R² targets; travel times and queues are checked on data not used for calibration; every parameter change is logged."
      },
      {
        "q": "Can you work as a sub-consultant?",
        "a": "Yes. Much of our work sits inside DPR, feasibility and traffic impact teams led by larger engineering consultancies."
      },
      {
        "q": "Do you work outside Maharashtra?",
        "a": "Yes. Recent models cover cities in Madhya Pradesh and Uttar Pradesh. Field surveys are organised locally; modelling is done from our studio."
      }
    ]
  },
  "careers": {
    "show": true,
    "label": "Careers",
    "metaTitle": "Careers in Traffic Modelling & Transport Data | Replicity",
    "metaDescription": "Work with Replicity on traffic simulation, transport modelling, surveys and mobility software in Chhatrapati Sambhajinagar. See open roles and send your CV.",
    "eyebrow": "Careers",
    "heading": "Build the models behind better roads.",
    "intro": "Replicity is a traffic simulation and transport modelling studio in Chhatrapati Sambhajinagar. We work on live corridor, junction and city-network studies, and develop our own simulation software.",
    "aboutHeading": "What you would work on",
    "points": [
      {
        "title": "Traffic modelling & simulation",
        "body": "Micro, meso and macro models of Indian corridors, junctions and city networks, calibrated against field data."
      },
      {
        "title": "Surveys & transport data",
        "body": "Classified counts, origin–destination studies, travel-time runs and the video analytics that feed every model."
      },
      {
        "title": "AI & data science",
        "body": "Congestion analysis and in-house software, including Replicity Traffic Studio and Replicity Argus."
      },
      {
        "title": "Junction design & road safety",
        "body": "Geometric design, signal timing and IRC:SP:88 road safety audits, with options tested in simulation first."
      }
    ],
    "rolesEyebrow": "Open roles",
    "rolesHeading": "Current openings.",
    "noJobsText": "There are no open roles at the moment. You can still send us your CV below and we will keep it in view for future positions.",
    "formEyebrow": "Apply",
    "formHeading": "Send your application.",
    "formIntro": "Tell us which position interests you and attach your CV. Applications go directly to our team.",
    "generalLabel": "General application",
    "consent": "By applying, you agree that Replicity may store your details and CV to assess your application.",
    "email": "replicityofficial@gmail.com",
    "jobs": []
  },
  "contact": {
    "eyebrow": "Start a project",
    "heading": "Discuss your traffic or transport project.",
    "lead": "Tell us the location, the problem and the decision you need to make. We reply within one working day with an approach and the data it needs.",
    "email": "replicityofficial@gmail.com",
    "phone": "+91 99602 51525",
    "whatsapp": "919960251525",
    "address": "Shop No. 1, Ground Floor, Vimal Shanti Building, Sharda Colony, Paithan Gate, Chhatrapati Sambhajinagar, Maharashtra 431001",
    "mapUrl": "https://maps.google.com/?q=Paithan+Gate+Chhatrapati+Sambhajinagar",
    "hours": "Mon–Sat, 10:00–19:00 IST",
    "formEndpoint": "",
    "projectTypes": [
      "Junction / corridor",
      "City-scale model",
      "Signal timing",
      "Junction design",
      "Traffic impact assessment",
      "Public transport",
      "Pedestrian study",
      "Crowd / event mobility",
      "Road safety audit",
      "Traffic surveys",
      "Other"
    ]
  },
  "meeting": {
    "label": "Meet Schedule",
    "bookingUrl": "https://calendly.com/transdecodex/30min",
    "heading": "Schedule a meeting",
    "intro": "Pick how and when to meet. We confirm the slot by email within one working day.",
    "modes": [
      "Video call (Google Meet)",
      "Phone call",
      "At our studio"
    ],
    "slots": [
      "10:00",
      "11:00",
      "12:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "18:00"
    ],
    "days": 10,
    "saturdays": true,
    "duration": 30
  },
  "footer": {
    "note": "Traffic simulation, transport modelling and mobility analytics for Indian cities.",
    "gstin": "27FWDPK9716H2Z4",
    "udyam": "Udyam-registered MSME",
    "linkedin": "",
    "copyright": "Replicity"
  },
  "advisory": {
    "eyebrow": "Advisory",
    "heading": "The advisors who guide our work.",
    "intro": "",
    "members": []
  },
  "analytics": {
    "ga4Id": ""
  }
};
