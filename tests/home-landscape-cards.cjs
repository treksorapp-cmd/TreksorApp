'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const file='app/(tabs)/home/index.tsx';
const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const patch=path.resolve('patches/compact-home-pillar-cards-windows.cjs');
// No portrait-size tiles remain. Preserve all text, overlays, routes and side-scroll.
assert(source.includes('pillarCardHeight=Math.max(204,Math.round(pillarCardWidth*0.60))'));
assert(source.includes('minHeight:pillarCardHeight'));
assert(!source.includes('minHeight:Math.max(390,260*fontScale)'));
for(const str of [
  'horizontal','snapToInterval={pillarStep}', 'onPress={()=>router.push(pillar.route)}',
  'accessibilityLabel={\`\${pillar.name}, \${index+1} of \${pillars.length}: \${pillar.subtitle}\`}',
  '{pillar.subtitle}', 'ENTER {pillar.name.toUpperCase()}', 'paddingRight:Math.max(PILLAR_INSET',
  'color:colors.text', 'colors.border', 'navyOverlay(0.98)'
])assert(source.includes(str),'Missing landscape card contract: '+str);
const parent=fs.mkdtempSync(path.join(os.tmpdir(),'treksor-landscape-fixture-'));
const project=path.join(parent,'TreksorApp');fs.mkdirSync(project);
try {
  cp.execFileSync('git',['init',project],{stdio:'ignore'});
  fs.symlinkSync(path.resolve('node_modules'),path.join(project,'node_modules'),'dir');
  const dest=path.join(project,file);fs.mkdirSync(path.dirname(dest),{recursive:true});
  // Later approved typography refinements are separate from the historical patch.
  // Verify those refinements in the real Home, and test the patch against its own output.
  const refinements=[
    ['slideTitle:{color:colors.text,fontSize:26,lineHeight:29,fontWeight:"600",letterSpacing:-0.5}','slideTitle:{color:colors.text,fontSize:26,lineHeight:32,fontWeight:"600",letterSpacing:-0.5}'],
    ['slideCaption:{color:"#E5DED2",fontSize:15,lineHeight:18,marginTop:2}','slideCaption:{color:"#E5DED2",fontSize:12,lineHeight:17,marginTop:3}'],
    ['slideAction:{marginTop:7,paddingTop:7,borderTopWidth:1,borderTopColor:colors.border,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}','slideAction:{marginTop:9,paddingTop:9,borderTopWidth:1,borderTopColor:colors.border,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}'],
    ['sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 8 }','sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }']
  ];
  let patchExpected=source;
  for(const [approved,patchOutput] of refinements){
    assert(source.includes(approved),'Approved Home typography missing: '+approved);
    patchExpected=patchExpected.replace(approved,patchOutput);
  }
  // Rebuild the historical portrait fixture from every current landscape rule.
  // The patch must then reproduce the approved Home exactly, without changing it.
  const reverse=[
    ['style={[styles.pillarSlide,{minHeight:pillarCardHeight}]}','style={[styles.pillarSlide,{minHeight:Math.max(390,260*fontScale)}]}'],
    ['<LinearGradient colors={[navyOverlay(0.04),navyOverlay(0.32),navyOverlay(0.98)]} locations={[0,0.32,1]} style={StyleSheet.absoluteFill}/>','<LinearGradient colors={[navyOverlay(0.08),navyOverlay(0.3),navyOverlay(0.96)]} locations={[0,0.42,1]} style={StyleSheet.absoluteFill}/>'],
    ['pillarSlide:{flex:1,borderRadius:18,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}','pillarSlide:{flex:1,borderRadius:20,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}'],
    ['slideTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:16,paddingTop:14}','slideTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:18}'],
    ['pillarIcon:{width:36,height:36,borderRadius:12,alignItems:"center",justifyContent:"center",backgroundColor:navyOverlay(0.58),borderWidth:1,borderColor:colors.border}','pillarIcon:{width:42,height:42,borderRadius:13,alignItems:"center",justifyContent:"center",backgroundColor:navyOverlay(0.58),borderWidth:1,borderColor:colors.border}'],
    ['slideBottom:{flex:1,justifyContent:"flex-end",paddingHorizontal:18,paddingBottom:14,paddingTop:12}','slideBottom:{flex:1,justifyContent:"flex-end",padding:22}'],
    ['slideTitle:{color:colors.text,fontSize:26,lineHeight:32,fontWeight:"600",letterSpacing:-0.5}','slideTitle:{color:colors.text,fontSize:32,lineHeight:38,fontWeight:"600",letterSpacing:-0.5}'],
    ['slideCaption:{color:"#E5DED2",fontSize:12,lineHeight:17,marginTop:3}','slideCaption:{color:"#D2CDC4",fontSize:14,lineHeight:21,marginTop:6}'],
    ['slideAction:{marginTop:9,paddingTop:9,borderTopWidth:1,borderTopColor:colors.border,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}','slideAction:{marginTop:20,paddingTop:16,borderTopWidth:1,borderTopColor:colors.border,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}'],
    ['sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }','sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 17 }']
  ];
  let old=patchExpected;
  for(const [current,previous] of reverse){
    assert(old.includes(current),'Approved landscape rule missing: '+current);
    old=old.replace(current,previous);
  }
  const declaration='  // Panoramic editorial cards: keep the entire pillar identity visible without\n'+
    '  // making visitors scroll through a tall portrait card.\n'+
    '  // Additional height preserves readability at larger accessibility text sizes.\n'+
    '  const pillarCardHeight=Math.max(204,Math.round(pillarCardWidth*0.60))+Math.max(0,Math.ceil((fontScale-1)*88));\n';
  assert(old.includes(declaration),'Approved height declaration missing');
  old=old.replace(declaration,'');
  fs.writeFileSync(dest,old);
  const run=(...args)=>cp.execFileSync(process.execPath,[patch,...args],{cwd:project,encoding:'utf8'});
  assert.match(run('--check'),/COMPATIBLE/);
  assert.equal(fs.readFileSync(dest,'utf8'),old,'Dry run must never modify file');
  assert.match(run(),/TARJETAS HORIZONTALES APLICADAS/);
  assert.equal(fs.readFileSync(dest,'utf8'),patchExpected,'Patch should reconstruct its original landscape UI; later approved refinements stay intact in Home');
  assert.match(run(),/TARJETAS HORIZONTALES YA APLICADAS/);
  assert.equal(fs.readdirSync(parent).filter(x=>x.startsWith('Treksor-cards-backup-')).length,1);
  console.log('PASS: landscape cards, content and snap retained, Windows patch reversible/idempotent');
}finally{fs.rmSync(parent,{force:true,recursive:true})}
