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
  db.exec(readFileSync(new URL('../api/migrations/0004_social_classification.sql', import.meta.url), 'utf8'));
  return db;
}

test('classification migration groups legacy category names', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = ON');
    for (const migration of migrations) db.exec(readFileSync(new URL(`../api/migrations/${migration}`, import.meta.url), 'utf8'));
    db.exec("INSERT INTO social_platforms(id,code,name) VALUES ('facebook','facebook','Facebook')");
    db.exec("INSERT INTO social_groups(id,platform_id,name) VALUES ('group','facebook','Group')");
    db.exec("INSERT INTO social_authors(id,platform_id) VALUES ('author','facebook')");
    db.prepare('INSERT INTO social_posts(id,platform_id,external_post_id,category) VALUES (?,?,?,?)').run(
      'one',
      'facebook',
      'one',
      '  Tin  '
    );
    db.exec("UPDATE social_posts SET group_id='group',author_id='author' WHERE id='one'");
    db.exec("INSERT INTO social_comments(id,platform_id,post_id,external_comment_id) VALUES ('comment','facebook','one','comment')");
    db.prepare('INSERT INTO social_posts(id,platform_id,external_post_id,category) VALUES (?,?,?,?)').run(
      'two',
      'facebook',
      'two',
      '\tTin\n'
    );
    db.prepare('INSERT INTO social_posts(id,platform_id,external_post_id,category) VALUES (?,?,?,?)').run(
      'four',
      'facebook',
      'four',
      '\u00a0Tin\u00a0'
    );
    db.prepare('INSERT INTO social_posts(id,platform_id,external_post_id,category) VALUES (?,?,?,?)').run(
      'three',
      'facebook',
      'three',
      'tin'
    );
    db.exec("INSERT INTO social_posts(id,platform_id,external_post_id,category) VALUES ('empty','facebook','empty','')");
    const sql = readFileSync(new URL('../api/migrations/0004_social_classification.sql', import.meta.url), 'utf8');
    db.exec(sql);
    const rows = db.prepare('SELECT category,category_id FROM social_posts ORDER BY id').all();
    assert.equal(rows.find((row) => row.category === 'Tin')?.category_id, rows.filter((row) => row.category === 'Tin')[1]?.category_id);
    assert.equal(db.prepare('SELECT count(*) AS n FROM social_categories').get().n, 2);
    assert.equal(db.prepare("SELECT category_id FROM social_posts WHERE id='empty'").get().category_id, null);
    assert.equal(db.prepare("SELECT count(*) AS n FROM social_comments WHERE id='comment'").get().n, 1);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally {
    db.close();
  }
});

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
