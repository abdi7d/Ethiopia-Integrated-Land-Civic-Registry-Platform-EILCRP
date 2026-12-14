import os
import re

base_dir = r"c:\Users\User\Desktop\yanol\house-registration-system\backend\app"
property_road_paths = [
    r"Models\Property.php",
    r"Models\Road.php",
    r"Models\PropertyUnit.php",
    r"Models\PropertyOwnership.php",
    r"Models\PropertyTenancyRecord.php",
    r"Models\RoadJurisdiction.php",
    r"Services\PropertyRegistry\PropertyRegistrationService.php",
    r"Services\PropertyRegistry\PropertySequenceService.php",
    r"Services\Road\RoadRegistryContextService.php",
    r"Services\Road\RoadJurisdictionService.php",
    r"Http\Controllers\Admin\PropertyRegistry\PropertyController.php",
    r"Http\Controllers\Admin\HouseRegistration\RoadController.php",
    r"Traits\SystemScope.php"
]

print("=== AUDIT FOR JURISDICTION DIRECT MODEL/TABLE QUERIES ===")
for rel in property_road_paths:
    fp = os.path.join(base_dir, rel)
    if not os.path.exists(fp):
        print(f"MISSING: {rel}")
        continue
    with open(fp, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read()

    # Check imports
    imports = re.findall(r"use\s+App\\Models\\Jurisdiction\b.*?;", content)
    # Check table queries
    table_queries = re.findall(r"(?:from|table|into|update)\s*\(\s*['\"]jurisdiction[s_]?.*?['\"]\)", content, re.IGNORECASE)
    # Check eloquent relations
    relations = re.findall(r"function\s+jurisdiction\s*\(", content)

    print(f"File: {rel}")
    if imports:
        print(f"  - IMPORTS: {imports}")
    else:
        print("  - IMPORTS: ZERO App\\Models\\Jurisdiction imports")
    if table_queries:
        print(f"  - DIRECT TABLE QUERIES: {table_queries}")
    else:
        print("  - DIRECT TABLE QUERIES: ZERO direct table queries")
    if relations:
        print(f"  - ELOQUENT RELATIONS: found {relations}")
    else:
        print("  - ELOQUENT RELATIONS: ZERO direct Jurisdiction relations")
