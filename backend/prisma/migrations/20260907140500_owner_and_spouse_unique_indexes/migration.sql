-- B2: Unique OWNER per family tree (PostgreSQL Partial Unique Index)
CREATE UNIQUE INDEX "unique_owner_per_tree" ON "family_tree_members"("familyTreeId") WHERE role = 'OWNER';

-- B3: Unique SPOUSE pair (A-B and B-A normalized via LEAST/GREATEST) per family tree
CREATE UNIQUE INDEX "unique_spouse_per_tree" ON "relationships"("familyTreeId", LEAST("partnerAId", "partnerBId"), GREATEST("partnerAId", "partnerBId")) WHERE type = 'SPOUSE';
