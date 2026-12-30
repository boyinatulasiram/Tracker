CREATE TABLE planner_versions (
 owner TEXT NOT NULL,
 revision INTEGER NOT NULL,
 stored_at INTEGER NOT NULL,
 payload TEXT NOT NULL,
 PRIMARY KEY (owner,revision)
);
