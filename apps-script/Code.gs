/**
 * THE CRATE — backend
 * A Google Sheet is the database, a Drive folder holds any photos you upload
 * from your phone (search-found posters are just linked by URL — no upload
 * needed for those). Deploy this as a Web App and paste the URL into
 * CONFIG.APPS_SCRIPT_URL in index.html.
 *
 * SETUP (one-time):
 *  1. script.google.com -> New project -> paste this whole file in, replacing
 *     the default code.
 *  2. Run the `setup` function once (top toolbar -> select "setup" -> Run).
 *     Approve the permissions it asks for. This creates the Sheet + Drive
 *     folder and prints their URLs to the execution log (View -> Logs).
 *  3. Deploy -> New deployment -> type "Web app".
 *       Execute as: Me
 *       Who has access: Anyone
 *     Deploy, then copy the Web app URL it gives you.
 *  4. Paste that URL into CONFIG.APPS_SCRIPT_URL near the top of index.html.
 */

var SHEET_NAME = 'Recs';
var FOLDER_NAME = 'The Crate — Photos';
var HEADERS = [
  'id','type','title','kind','artist','recommendTo','note','synopsis',
  'imdbRating','year','genre','posterUrl','coverUrl','qrUrl','spotifyLink','rating','createdAt'
];

function setup(){
  var sheet = getSheet_();
  var folder = getFolder_();
  Logger.log('Sheet ready: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  Logger.log('Drive folder ready: ' + folder.getUrl());
  Logger.log('Now use Deploy > New deployment > Web app.');
}

function getSheet_(){
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  var ss;
  if (ssId){
    try { ss = SpreadsheetApp.openById(ssId); } catch(e){ ss = null; }
  }
  if (!ss){
    ss = SpreadsheetApp.create('The Crate Data');
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet){
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getFolder_(){
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('FOLDER_ID');
  if (folderId){
    try { return DriveApp.getFolderById(folderId); } catch(e){ /* fall through */ }
  }
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

function doGet(e){
  try{
    var action = e.parameter.action || 'list';
    if (action === 'list'){
      return json_({ ok:true, recs: listRecs_() });
    }
    return json_({ ok:false, error:'Unknown action' });
  }catch(err){
    return json_({ ok:false, error: String(err) });
  }
}

function doPost(e){
  try{
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'add'){
      return json_({ ok:true, rec: addRec_(body.rec) });
    }
    if (body.action === 'delete'){
      deleteRec_(body.id);
      return json_({ ok:true });
    }
    return json_({ ok:false, error:'Unknown action' });
  }catch(err){
    return json_({ ok:false, error: String(err) });
  }
}

function json_(obj){
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function listRecs_(){
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  var recs = [];
  for (var i = 1; i < values.length; i++){
    var row = values[i];
    if (!row[0]) continue;
    var rec = {};
    for (var c = 0; c < HEADERS.length; c++){ rec[HEADERS[c]] = row[c]; }
    rec.rating = Number(rec.rating) || 0;
    rec.createdAt = Number(rec.createdAt) || 0;
    recs.push(rec);
  }
  return recs;
}

function addRec_(rec){
  var sheet = getSheet_();
  var folder = getFolder_();
  rec.id = rec.id || Utilities.getUuid();
  rec.createdAt = rec.createdAt || Date.now();

  rec.posterUrl = storeImageIfNeeded_(rec.posterDataUrl || rec.posterUrl, folder);
  rec.coverUrl = storeImageIfNeeded_(rec.coverDataUrl || rec.coverUrl, folder);
  rec.qrUrl = storeImageIfNeeded_(rec.qrDataUrl || rec.qrUrl, folder);

  var row = HEADERS.map(function(h){ return rec[h] !== undefined ? rec[h] : ''; });
  sheet.appendRow(row);

  var out = {};
  HEADERS.forEach(function(h){ out[h] = rec[h] !== undefined ? rec[h] : ''; });
  return out;
}

function deleteRec_(id){
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--){
    if (values[i][0] === id){ sheet.deleteRow(i + 1); break; }
  }
}

/**
 * If given a data: URL, uploads it to Drive and returns a hotlinkable
 * thumbnail URL. If given a regular http(s) URL already, passes it through
 * unchanged (search-found artwork doesn't need to be re-hosted).
 */
function storeImageIfNeeded_(value, folder){
  if (!value) return '';
  if (value.indexOf('data:') !== 0) return value;
  var match = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return '';
  var mime = match[1];
  var bytes = Utilities.base64Decode(match[2]);
  var blob = Utilities.newBlob(bytes, mime, 'img_' + Date.now() + '.jpg');
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w800';
}
