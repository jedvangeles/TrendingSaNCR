import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,repairImportedRecord} from './importer.mjs';

test('video exports retain their publication date and count as uploads',()=>{
  const {records:[video]}=normalize('url,video_id,published_at,title\nhttps://youtu.be/abc,abc,2026-12-01,First upload');
  assert.equal(video.type,'content');
  assert.equal(video.published_at,'2026-12-01T00:00:00.000Z');
  assert.deepEqual(repairImportedRecord({...video,type:'profile',key:'old'}),video);
});

test('caption-only posts keep their visible text after import or upgrade',()=>{
  const {records:[post]}=normalize('url,post_id,caption\nhttps://instagram.com/p/demo,demo,Great work');
  assert.equal(post.text,'Great work');
  assert.equal(repairImportedRecord({...post,text:null}).text,post.text);
});

test('different comments on the same post stay distinct on repeat import',()=>{
  const csv='post_url,comment_text,username\nhttps://facebook.com/example/posts/1,one,a\nhttps://facebook.com/example/posts/1,two,b\nhttps://facebook.com/example/posts/1,one,a';
  const result=normalize(csv);
  assert.equal(result.records.length,2);
  assert.equal(result.duplicates,1);
  assert.deepEqual(normalize(csv).records,result.records);
});
