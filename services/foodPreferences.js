exports.allergies={
  peanuts:['peanut','groundnut'],
  tree_nuts:['almond','cashew','walnut','pecan','pistachio','hazelnut','macadamia','pine nut','brazil nut','chestnut'],
  dairy:['milk','butter','ghee','cheese','cream','yogurt','yoghurt','whey','casein','lactose'],
  eggs:['egg','eggs','albumin','mayonnaise'],
  wheat_gluten:['wheat','barley','rye','semolina','durum','spelt','bulgur','couscous','breadcrumbs','gluten'],
  soy:['soy','soya','tofu','edamame','miso','tempeh'],
  sesame:['sesame','tahini'],
  fish:['fish','anchovy','anchovies','salmon','tuna','cod','sardine'],
  shellfish:['shrimp','prawn','crab','lobster','crayfish','clam','mussel','oyster','scallop']
};
exports.diets={vegetarian:'Vegetarian',vegan:'Vegan',pescatarian:'Pescatarian',gluten_free:'Gluten-free',dairy_free:'Dairy-free'};
exports.allowedAllergies=Object.keys(exports.allergies);
exports.allowedDiets=Object.keys(exports.diets);
exports.regexPatternsFor=(selected=[])=>selected.filter(key=>exports.allergies[key]).flatMap(key=>exports.allergies[key]).map(term=>`(^|[^[:alnum:]])${term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([^[:alnum:]]|$)`);
exports.containsAllergen=(text,selected=[])=>{const value=String(text||'').toLowerCase();return selected.filter(key=>exports.allergies[key]).some(key=>exports.allergies[key].some(term=>new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([^a-z0-9]|$)`,'i').test(value)));};
