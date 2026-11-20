const mongoose = require("mongoose");
const { ObjectId } = mongoose.Types;

const rawData = {
  "laundry_facility": [
    {
      "_id": "693a94146fde38943b585839",
      "type": "laundry_facility",
      "__v": 0,
      "data": [
        { "name": "In-Unit W Washer/Dryers", "slug": "in-unit-w-washerdryers", "description": null, "is_active": true, "_id": "693a9414580a22506156677c" },
        { "name": "In-Unit Washer/Dryer", "slug": "in-unit-washerdryer", "description": null, "is_active": true, "_id": "693a94b1580a225061566780" },
        { "name": "Washer/Dryer Hookups", "slug": "washerdryer-hookups", "description": null, "is_active": true, "_id": "693a94b1580a225061566781" },
        { "name": "Shared Laundry Room", "slug": "shared-laundry-room", "description": null, "is_active": true, "_id": "693a94b1580a225061566782" },
        { "name": "On-Site Laundry Facility", "slug": "on-site-laundry-facility", "description": null, "is_active": true, "_id": "693a94b1580a225061566783" },
        { "name": "Coin-Operated Machines", "slug": "coin-operated-machines", "description": null, "is_active": true, "_id": "693a94b1580a225061566784" },
        { "name": "Card-Operated Machines", "slug": "card-operated-machines", "description": null, "is_active": true, "_id": "693a94b1580a225061566785" },
        { "name": "Laundry Service / Valet", "slug": "laundry-service-valet", "description": null, "is_active": true, "_id": "693a94b1580a225061566786" },
        { "name": "Dry Cleaning Service", "slug": "dry-cleaning-service", "description": null, "is_active": true, "_id": "693a94b1580a225061566787" },
        { "name": "Laundromat Nearby", "slug": "laundromat-nearby", "description": null, "is_active": true, "_id": "693a94b1580a225061566788" },
        { "name": "Washer Only", "slug": "washer-only", "description": null, "is_active": true, "_id": "693a94b1580a225061566789" },
        { "name": "Dryer Only", "slug": "dryer-only", "description": null, "is_active": true, "_id": "693a94b1580a22506156678a" },
        { "name": "Eco-Friendly Laundry Facility", "slug": "eco-friendly-laundry-facility", "description": null, "is_active": true, "_id": "693a94b1580a22506156678b" },
        { "name": "24/7 Laundry Access", "slug": "247-laundry-access", "description": null, "is_active": true, "_id": "693a94b1580a22506156678c" },
        { "name": "Laundry Pickup & Delivery", "slug": "laundry-pickup-and-delivery", "description": null, "is_active": true, "_id": "693a94b1580a22506156678d" },
        { "name": "Ironing & Folding Station", "slug": "ironing-and-folding-station", "description": null, "is_active": true, "_id": "693a94b1580a22506156678e" },
        { "name": "Central", "slug": "central", "description": null, "is_active": true, "_id": "693a9593580a225061566794" },
        { "name": "Downtown", "slug": "downtown", "description": null, "is_active": true, "_id": "693a9593580a225061566795" },
        { "name": "Riverside", "slug": "riverside", "description": null, "is_active": true, "_id": "693a9593580a225061566796" },
        { "name": "Lakeside", "slug": "lakeside", "description": null, "is_active": true, "_id": "693a9593580a225061566797" },
        { "name": "West End", "slug": "west-end", "description": null, "is_active": true, "_id": "693a9593580a225061566798" },
        { "name": "East End", "slug": "east-end", "description": null, "is_active": true, "_id": "693a9593580a225061566799" },
        { "name": "North Valley", "slug": "north-valley", "description": null, "is_active": true, "_id": "693a9593580a22506156679a" },
        { "name": "South Park", "slug": "south-park", "description": null, "is_active": true, "_id": "693a9593580a22506156679b" },
        { "name": "Greenfield", "slug": "greenfield", "description": null, "is_active": true, "_id": "693a9593580a22506156679c" },
        { "name": "Hilltop", "slug": "hilltop", "description": null, "is_active": true, "_id": "693a9593580a22506156679d" },
        { "name": "Meadowville", "slug": "meadowville", "description": null, "is_active": true, "_id": "693a9593580a22506156679e" },
        { "name": "Oakwood", "slug": "oakwood", "description": null, "is_active": true, "_id": "693a9593580a22506156679f" },
        { "name": "Maple Grove", "slug": "maple-grove", "description": null, "is_active": true, "_id": "693a9593580a2250615667a0" },
        { "name": "Brookside", "slug": "brookside", "description": null, "is_active": true, "_id": "693a9593580a2250615667a1" },
        { "name": "Sunnyvale", "slug": "sunnyvale", "description": null, "is_active": true, "_id": "693a9593580a2250615667a2" },
        { "name": "Highland", "slug": "highland", "description": null, "is_active": true, "_id": "693a9593580a2250615667a3" },
        { "name": "Midtown", "slug": "midtown", "description": null, "is_active": true, "_id": "693a9593580a2250615667a4" },
        { "name": "Springdale", "slug": "springdale", "description": null, "is_active": true, "_id": "693a9593580a2250615667a5" },
        { "name": "Rosewood", "slug": "rosewood", "description": null, "is_active": true, "_id": "693a9593580a2250615667a6" },
        { "name": "Fairview", "slug": "fairview", "description": null, "is_active": true, "_id": "693a9593580a2250615667a7" }
      ]
    }
  ],
  "furnishing_types": [
    {
      "_id": "693a96466fde38943b585c71",
      "type": "furnishing_types",
      "__v": 0,
      "data": [
        { "name": "Unfurnished", "slug": "unfurnished", "description": null, "is_active": true, "_id": "693a9646580a2250615667c7" },
        { "name": "Semi-Furnished", "slug": "semi-furnished", "description": null, "is_active": true, "_id": "693a9646580a2250615667c8" },
        { "name": "Fully Furnished", "slug": "fully-furnished", "description": null, "is_active": true, "_id": "693a9646580a2250615667c9" },
        { "name": "Partially Furnished", "slug": "partially-furnished", "description": null, "is_active": true, "_id": "693a9646580a2250615667ca" },
        { "name": "Custom/By Agreement", "slug": "customby-agreement", "description": null, "is_active": true, "_id": "693a9646580a2250615667cb" }
      ]
    }
  ],
  "kitchen_appliances": [
    {
      "_id": "693a977e6fde38943b585e70",
      "type": "kitchen_appliances",
      "__v": 0,
      "data": [
        { "name": "Refrigerator", "slug": "refrigerator", "description": null, "is_active": true, "_id": "693a977e580a2250615667d1" },
        { "name": "Freezer", "slug": "freezer", "description": null, "is_active": true, "_id": "693a977e580a2250615667d2" },
        { "name": "Cooktop (Gas)", "slug": "cooktop-gas", "description": null, "is_active": true, "_id": "693a977e580a2250615667d3" },
        { "name": "Cooktop (Electric/Induction)", "slug": "cooktop-electricinduction", "description": null, "is_active": true, "_id": "693a977e580a2250615667d4" },
        { "name": "Oven", "slug": "oven", "description": null, "is_active": true, "_id": "693a977e580a2250615667d5" },
        { "name": "Microwave", "slug": "microwave", "description": null, "is_active": true, "_id": "693a977e580a2250615667d6" },
        { "name": "Dishwasher", "slug": "dishwasher", "description": null, "is_active": true, "_id": "693a977e580a2250615667d7" },
        { "name": "Range Hood/Chimney", "slug": "range-hoodchimney", "description": null, "is_active": true, "_id": "693a977e580a2250615667d8" },
        { "name": "Water Purifier/RO", "slug": "water-purifierro", "description": null, "is_active": true, "_id": "693a977e580a2250615667d9" },
        { "name": "Toaster", "slug": "toaster", "description": null, "is_active": true, "_id": "693a977e580a2250615667da" },
        { "name": "Mixer/Grinder", "slug": "mixergrinder", "description": null, "is_active": true, "_id": "693a977e580a2250615667db" },
        { "name": "Coffee Maker", "slug": "coffee-maker", "description": null, "is_active": true, "_id": "693a977e580a2250615667dc" },
        { "name": "Kettle", "slug": "kettle", "description": null, "is_active": true, "_id": "693a977e580a2250615667dd" }
      ]
    }
  ],
  "outdoor_features": [
    {
      "_id": "693a978e6fde38943b585e89",
      "type": "outdoor_features",
      "__v": 0,
      "data": [
        { "name": "Balcony", "slug": "balcony", "description": null, "is_active": true, "_id": "693a978e580a2250615667e1" },
        { "name": "Terrace", "slug": "terrace", "description": null, "is_active": true, "_id": "693a978e580a2250615667e2" },
        { "name": "Patio", "slug": "patio", "description": null, "is_active": true, "_id": "693a978e580a2250615667e3" },
        { "name": "Deck", "slug": "deck", "description": null, "is_active": true, "_id": "693a978e580a2250615667e4" },
        { "name": "Private Garden", "slug": "private-garden", "description": null, "is_active": true, "_id": "693a978e580a2250615667e5" },
        { "name": "Shared Garden", "slug": "shared-garden", "description": null, "is_active": true, "_id": "693a978e580a2250615667e6" },
        { "name": "Rooftop Access", "slug": "rooftop-access", "description": null, "is_active": true, "_id": "693a978e580a2250615667e7" },
        { "name": "Garage", "slug": "garage", "description": null, "is_active": true, "_id": "693a978e580a2250615667e8" },
        { "name": "Carport", "slug": "carport", "description": null, "is_active": true, "_id": "693a978e580a2250615667e9" },
        { "name": "Driveway", "slug": "driveway", "description": null, "is_active": true, "_id": "693a978e580a2250615667ea" },
        { "name": "Shed/Storage", "slug": "shedstorage", "description": null, "is_active": true, "_id": "693a978e580a2250615667eb" },
        { "name": "Swimming Pool", "slug": "swimming-pool", "description": null, "is_active": true, "_id": "693a978e580a2250615667ec" },
        { "name": "Courtyard", "slug": "courtyard", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d17d" },
        { "name": "Back yard", "slug": "back-yard", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d17e" },
        { "name": "Fully Fenced Yard", "slug": "fully-fenced-yard", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d17f" },
        { "name": "Front yard", "slug": "front-yard", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d180" },
        { "name": "Garden", "slug": "garden", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d181" },
        { "name": "Terrace / Rooftop", "slug": "terrace-rooftop", "description": null, "is_active": true, "_id": "6a1443a91ef124cbe5d4d182" },
        { "name": "Terrace/Rooftop", "slug": "terracerooftop", "description": null, "is_active": true, "_id": "6a1443f61ef124cbe5d4d186" }
      ]
    }
  ],
  "outdoor_entertaining_areas": [
    {
      "_id": "693a979f6fde38943b585eaa",
      "type": "outdoor_entertaining_areas",
      "__v": 0,
      "data": [
        { "name": "BBQ Area", "slug": "bbq-area", "description": null, "is_active": true, "_id": "693a979f580a2250615667f0" },
        { "name": "Pergola", "slug": "pergola", "description": null, "is_active": true, "_id": "693a979f580a2250615667f1" },
        { "name": "Gazebo", "slug": "gazebo", "description": null, "is_active": true, "_id": "693a979f580a2250615667f2" },
        { "name": "Fire Pit", "slug": "fire-pit", "description": null, "is_active": true, "_id": "693a979f580a2250615667f3" },
        { "name": "Outdoor Kitchen", "slug": "outdoor-kitchen", "description": null, "is_active": true, "_id": "693a979f580a2250615667f4" },
        { "name": "Dining Area", "slug": "dining-area", "description": null, "is_active": true, "_id": "693a979f580a2250615667f5" },
        { "name": "Lounge Seating", "slug": "lounge-seating", "description": null, "is_active": true, "_id": "693a979f580a2250615667f6" },
        { "name": "Kids Play Area", "slug": "kids-play-area", "description": null, "is_active": true, "_id": "693a979f580a2250615667f7" },
        { "name": "Courtyard", "slug": "courtyard", "description": null, "is_active": true, "_id": "693a979f580a2250615667f8" },
        { "name": "Outdoor Lighting", "slug": "outdoor-lighting", "description": null, "is_active": true, "_id": "693a979f580a2250615667f9" },
        { "name": "Covered Alfresco Area", "slug": "covered-alfresco-area", "description": null, "is_active": true, "_id": "6a1444531ef124cbe5d4d18c" },
        { "name": "Fire Pit Area", "slug": "fire-pit-area", "description": null, "is_active": true, "_id": "6a1444531ef124cbe5d4d18d" }
      ]
    }
  ],
  "amenities": [
    {
      "_id": "693a97b06fde38943b585ece",
      "type": "amenities",
      "__v": 0,
      "data": [
        { "name": "Air Conditioning", "slug": "air-conditioning", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5bf" },
        { "name": "Pet Friendly", "slug": "pet-friendly", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c0" },
        { "name": "Furnished", "slug": "furnished", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c1" },
        { "name": "Balcony", "slug": "balcony", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c2" },
        { "name": "Parking", "slug": "parking", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c3" },
        { "name": "Gym", "slug": "gym", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c4" },
        { "name": "Pool", "slug": "pool", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c5" },
        { "name": "Lift Access", "slug": "lift-access", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c6" },
        { "name": "Near Public Transport", "slug": "near-public-transport", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c7" },
        { "name": "Work From Home Space", "slug": "work-from-home-space", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c8" },
        { "name": "Bills Included", "slug": "bills-included", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5c9" },
        { "name": "Dishwasher", "slug": "dishwasher", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5ca" },
        { "name": "Laundry", "slug": "laundry", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5cb" },
        { "name": "Garden/Courtyard", "slug": "gardencourtyard", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5cc" },
        { "name": "Security Building", "slug": "security-building", "description": null, "is_active": true, "_id": "6a3147d81ef124cbe5d4e5cd" }
      ]
    }
  ]
};

async function seed() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/rentmatchDB");
    const collection = mongoose.connection.db.collection("property_masters");

    for (const [key, docArray] of Object.entries(rawData)) {
      for (const item of docArray) {
        const docToInsert = {
          _id: new ObjectId(item._id),
          type: item.type,
          __v: item.__v || 0,
          data: item.data.map((d) => ({
            ...d,
            _id: new ObjectId(d._id)
          }))
        };

        await collection.replaceOne(
          { type: item.type },
          docToInsert,
          { upsert: true }
        );
        console.log(`✅ Upserted ${item.type} (${docToInsert.data.length} items)`);
      }
    }

    console.log("\n🎉 All master data (except suburb) inserted successfully into rentmatchDB.property_masters!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding master data:", err);
    process.exit(1);
  }
}

seed();
