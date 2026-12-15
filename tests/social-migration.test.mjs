import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const migrations = ['0001_initial.sql', '0002_auth_accounts.sql', '0003_social.sql'];
function database(withUser) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const migration of migrations.slice(0, 2)) db.exec(readFileSync(new URL(`../api/migrations/${migration}`, import.meta.url), 'utf8'));
  if (withUser)
    db.prepare(
      "INSERT INTO users(id,email,name,password_hash,role) VALUES ('admin','admin@example.test','Admin','hash','super_admin')"
    ).run();
  db.exec(readFileSync(new URL('../api/migrations/0003_social.sql', import.meta.url), 'utf8'));
  return db;
}

for (const withUser of [false, true]) {
  test(`social migration applies with ${withUser ? 'existing accounts' : 'an empty database'}`, () => {
    const db = database(withUser);
    try {
      assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, withUser ? 1 : 0);
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
      db.exec("INSERT INTO social_platforms(id,code,name) VALUES ('facebook','facebook','Facebook'),('other','other','Other')");
      db.exec("INSERT INTO social_groups(id,platform_id,name) VALUES ('group','facebook','Group')");
      db.exec("INSERT INTO social_authors(id,platform_id) VALUES ('unknown','facebook')");
      db.exec(
        "INSERT INTO social_authors(id,platform_id,identity_namespace,external_id) VALUES ('author','facebook','facebook-user','123')"
      );
      db.exec(
        "INSERT INTO social_posts(id,platform_id,group_id,external_post_id,author_id) VALUES ('post','facebook','group','123','author')"
      );
      db.exec("INSERT INTO social_posts(id,platform_id,external_post_id) VALUES ('post2','facebook','124')");
      db.exec("INSERT INTO social_comments(id,platform_id,post_id,external_comment_id) VALUES ('parent','facebook','post','1')");
      db.exec(
        "INSERT INTO social_comments(id,platform_id,post_id,external_comment_id,parent_comment_id) VALUES ('reply','facebook','post','2','parent')"
      );
      assert.throws(
        () => db.exec("INSERT INTO social_posts(id,platform_id,external_post_id) VALUES ('duplicate','facebook','123')"),
        /UNIQUE/
      );
      assert.throws(
        () => db.exec("INSERT INTO social_posts(id,platform_id,group_id,external_post_id) VALUES ('wrong-group','other','group','9')"),
        /FOREIGN KEY/
      );
      assert.throws(
        () => db.exec("INSERT INTO social_posts(id,platform_id,external_post_id,author_id) VALUES ('wrong-author','other','9','author')"),
        /FOREIGN KEY/
      );
      assert.throws(
        () =>
          db.exec(
            "INSERT INTO social_comments(id,platform_id,post_id,external_comment_id,parent_comment_id) VALUES ('self','facebook','post','3','self')"
          ),
        /CHECK/
      );
      assert.throws(
        () =>
          db.exec(
            "INSERT INTO social_comments(id,platform_id,post_id,external_comment_id,parent_comment_id) VALUES ('cross','facebook','post2','3','parent')"
          ),
        /FOREIGN KEY/
      );
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    } finally {
      db.close();
    }
  });
}
