const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateCondition } = require('../dist/cjs/condition');
const { isMapDisplayCondition, isMapScene, isMapSceneIndex } = require('../dist/cjs/map');
function scene() { return { schema:1,id:'teyvat',label:'Teyvat',bounds:[{x:-1,y:-1},{x:1,y:1}],overlays:[],markers:[],regions:[],layers:[],states:[],issues:[] }; }

test('computed floor names accept only converted completed-step bindings', () => {
    const condition={id:'task-step',type:'step',task:'ripe_for_trouble',step:21,state:'finished',title:'Task',subtitle:'Talk'};
    const choice={id:'name',label:'Name',evidence:'source',options:[{id:'fulfilled',label:'Yes'},{id:'unfulfilled',label:'No'}],taskCondition:condition};
    assert(isMapScene({...scene(),states:[choice]}));
    const namedScene=(condition,evidence='inferred',state=choice)=>({...scene(),states:[state],
        markers:[{id:'place',kind:'label',position:{x:0,y:0},label:'Old',description:'',
            labelVariants:[{label:'New',condition,completionEvidence:evidence}]}]});
    const matches={type:'selected',key:'name',values:['fulfilled']};
    assert(isMapScene(namedScene([matches])));
    assert(!isMapScene(namedScene([{...matches,values:['unfulfilled']}])));
    assert(!isMapScene(namedScene([matches],'raw')));
    assert(!isMapScene(namedScene([matches],'inferred',{...choice,taskCondition:undefined})));
    assert(!isMapScene(namedScene([matches, matches, 'and'])));
    for(const bad of [{...choice,default:'fulfilled'},{...choice,taskCondition:{...condition,task:null}},
        {...choice,taskCondition:{...condition,sourceQuest:7502012}},{...choice,taskCondition:{...condition,state:'failed'}},
        {...choice,options:[{id:'fulfilled',label:'Yes'}]}]) assert(!isMapScene({...scene(),states:[bad]}));
    const overlay={id:'image',image:'/images/a.png',label:'',bounds:[{x:0,y:0},{x:1,y:1}],kind:'cover',zIndex:1,evidence:'native'};
    const state={id:'preview',label:'Preview',evidence:'preview',options:[{id:'hidden',label:'Hidden'},{id:'visible',label:'Visible'}]};
    const mask={id:'mask',label:'Mask',overlayIds:['image'],previewKey:'preview',rules:[],issues:[],replay:{initialVisible:null,visibleOption:'visible',evidence:'inferred'}};
    assert(isMapScene({...scene(),overlays:[overlay],states:[state],maskConditions:[mask]}));
    assert(!isMapScene({...scene(),overlays:[overlay],states:[state],maskConditions:[{...mask,replay:{...mask.replay,initialVisible:'unknown'}}]}));
});
test('map conditions preserve unknown values with three-valued conjunction and disjunction',()=>{
    const missing={type:'selected',key:'state',values:['yes']};
    assert.equal(evaluateCondition([missing],{}),undefined);
    assert.equal(evaluateCondition([missing,{type:'constant',value:false},'and'],{}),false);
    assert.equal(evaluateCondition([missing,{type:'constant',value:true},'or'],{}),true);
    assert(isMapDisplayCondition([missing,'not']));
    for (const malformed of [[{type:'regex',expression:'.*'}], [], [missing, 'or'], [missing, missing], {op:'selected', key:'state', values:['yes']}])
        assert(!isMapDisplayCondition(malformed));
});
test('map scene contract rejects unknown keys, invalid coordinates and dangling state options',()=>{
    assert(isMapScene(scene()));
    assert(!isMapScene({...scene(),source:{}}));
    const layer={id:'floor',label:'Default name',groupId:'group',order:0};
    assert(isMapScene({...scene(),layers:[layer]}));
    assert(!isMapScene({...scene(),layers:[{...layer,oldLabel:'Unused name'}]}));
    assert(!isMapScene({...scene(),bounds:[{x:NaN,y:1},{x:1,y:1}]}));
    const overlay={id:'a',image:'/images/a.png',label:'',bounds:[{x:0,y:0},{x:1,y:1}],kind:'cover',zIndex:1,evidence:'native'};
    for (const [field, value] of [['kind','cover'], ['conditionEvidence','source'], ['blend','additive']]) {
        assert(isMapScene({...scene(),overlays:[{...overlay,[field]:value}]}));
        assert(!isMapScene({...scene(),overlays:[{...overlay,[field]:[value]}]}), field);
    }
    assert(!isMapScene({...scene(),overlays:[{...overlay,opacity:NaN}]}));
    assert(!isMapScene({...scene(),overlays:[{...overlay,layerId:'missing-floor'}]}));
    assert(!isMapScene({...scene(),overlays:[{...overlay,condition:[{type:'selected',key:'missing',values:['yes']}]}]}));
    assert(isMapScene({...scene(),overlays:[{...overlay,condition:[{type:'selected',key:'state',values:['yes']}]}],states:[{id:'state',label:'State',options:[{id:'yes',label:'Yes'}],evidence:'source'}]}));
    assert(isMapSceneIndex({schema:1,scenes:[{id:'teyvat',label:'Teyvat',counts:{overlays:1,markers:1,regions:1,layers:1}}]}));
});

test('textured boundary meshes reject invalid indices and incomplete texture coordinates',()=>{
    const mesh={vertices:[{x:0,y:0},{x:1,y:0},{x:0,y:1}],triangles:[[0,1,2]],uv:[[0,0],[1,0],[0,1]],texture:'/images/rim.png',color:[1,.5,.5],opacity:.28,blend:'additive',zIndex:100001};
    const region={id:'rim',label:'Boundary',rings:[],kind:'playable-boundary',evidence:'native',mesh};
    assert(isMapScene({...scene(),regions:[region]}));
    assert(!isMapScene({...scene(),regions:[{...region,kind:[region.kind]}]}));
    assert(!isMapScene({...scene(),regions:[{...region,mesh:{...mesh,blend:[mesh.blend]}}]}));
    assert(!isMapScene({...scene(),regions:[{...region,mesh:{...mesh,triangles:[[0,1,3]]}}]}));
    assert(!isMapScene({...scene(),regions:[{...region,mesh:{...mesh,uv:[[0,0]]}}]}));
    assert(!isMapScene({...scene(),regions:[{...region,mesh:{...mesh,texture:'D:/source.png'}}]}));
});

test('marker icons accept only converted local PNG paths',()=>{
    const marker={id:'place',label:'Place',description:'',position:{x:0,y:0},kind:'place'};
    assert(isMapScene({...scene(),markers:[marker]}));
    assert(!isMapScene({...scene(),markers:[{...marker,kind:[marker.kind]}]}));
    assert(isMapScene({...scene(),markers:[{...marker,icon:'/images/map/icons/example.png'}]}));
    for (const icon of ['UI_Alchemy','D:/source.png','https://example.com/a.png','/images/../escape.png','/images/a.svg',null])
        assert(!isMapScene({...scene(),markers:[{...marker,icon}]}));
});

test('text labels are distinct from icon places and retain ordinary scene validation',()=>{
    const label={id:'label',recordId:'label',label:'Original text',description:'',position:{x:10,y:20},kind:'label',labelMinZoom:-2};
    assert(isMapScene({...scene(),markers:[label]}));
    for (const invalid of [{...label,position:{x:NaN,y:20}},{...label,labelMinZoom:Infinity},{...label,textKey:'raw-game-key'},
        {...label,condition:[{type:'selected',key:'missing',values:['yes']}]}]) assert(!isMapScene({...scene(),markers:[invalid]}));
});

test('area objects keep independent parts and reject invalid geometry or parent links',()=>{
    const parent={id:'world-area-1300',recordId:'world-area-1300',label:'苍风高地',description:'',level:1,polygons:[]};
    const polygon={points:[{x:1,y:2},{x:3,y:2},{x:2,y:4}],maximumHeight:190};
    const child={...parent,id:'world-area-1402',recordId:'world-area-1402',label:'奔狼领',level:2,parentId:parent.id,polygons:[polygon,{...polygon,minimumHeight:180,maximumHeight:217}]};
    const valid=areas=>isMapScene({...scene(),areas});
    assert(valid([parent,child]));
    const withName = condition => ({...child,labelVariants:[{label:'Alternate',condition}]});
    assert(valid([parent,withName([{type:'constant',value:true}])]));
    assert(!valid([parent,withName([{type:'selected',key:'missing',values:['new']}])]));
    assert(!valid([parent,withName([{raw:'quest'}])]));
    assert(!valid([child]));
    assert(!valid([parent,parent]));
    assert(!valid([parent,{...child,parentId:child.id}]));
    assert(!valid([{...parent,parentId:child.id},child]));
    assert(!valid([parent,{...child,level:3}]));
    assert(!valid([parent,{...child,areaType:'LEVEL_2'}]));
    for (const invalid of [{...polygon,points:polygon.points.slice(0,2)},{...polygon,minimumHeight:NaN},{...polygon,minimumHeight:200},{...polygon,points:[...polygon.points,{x:Infinity,y:1}]},{...polygon,roadPoints:[]}])
        assert(!valid([parent,{...child,polygons:[invalid]}]));
    assert(isMapSceneIndex({schema:1,scenes:[{id:'teyvat',label:'Teyvat',counts:{overlays:0,markers:0,regions:0,layers:0,areas:2}}]}));
});

test('mask evidence validates converted task expressions and exact image/preview references',()=>{
    const overlay={id:'mask',image:'/images/mask.png',label:'',bounds:[{x:0,y:0},{x:1,y:1}],kind:'cover',zIndex:1,evidence:'native'};
    const state={id:'preview',label:'Preview',evidence:'preview',options:[{id:'hidden',label:'Hidden'}],default:'hidden'};
    const token={id:'step',type:'step',task:'maintained-task',step:2,state:'finished',title:'Quest',subtitle:'Step'};
    const group={id:'group',label:'Mask',overlayIds:['mask'],previewKey:'preview',issues:[],rules:[{id:'change',kind:'event',label:'On completion',when:[token],effect:'Set state value 1'}]};
    const valid=value=>isMapScene({...scene(),overlays:[overlay],states:[state],maskConditions:value});
    assert(valid([group]));
    assert(!valid([{...group,rules:[{...group.rules[0],kind:['event']}]}]));
    const selector={...group.rules[0],kind:'selector',previewOption:'hidden'};
    assert(valid([{...group,rules:[selector]}]));
    assert(!valid([{...group,rules:[{...selector,previewOption:'missing'}]}]));
    assert(!valid([{...group,rules:[{...selector,kind:'event'}]}]));
    assert(!valid([{...group,rules:[{...selector,when:[]}]}]));
    assert(!valid([{...group,previewKey:'missing'}]));
    assert(!valid([{...group,overlayIds:['missing']}])) ;
    assert(!valid([group,{...group,id:'duplicate-image'}]));
    for(const when of [[token,'and'],[token,token],[{...token,source_field:'raw'}],[{...token,state:'QUEST_STATE_FINISHED'}],[{...token,state:['finished']}],['not']])
        assert(!valid([{...group,rules:[{...group.rules[0],when}]}]));
    assert(valid([{...group,rules:[{...group.rules[0],when:[token,token,'and',token,'or','not']}]}]));
});

test('spatial mask groups cover every mask once and preserve all related conditions',()=>{
    const overlays=['a','b'].map(id=>({id,image:`/images/${id}.png`,label:'',bounds:[{x:0,y:0},{x:10,y:10}],kind:'cover',zIndex:1,evidence:'native'}));
    const states=['a','b'].map(id=>({id:`preview-${id}`,label:'Preview',evidence:'preview',options:[{id:'hidden',label:'Hidden'}]}));
    const conditions=['a','b'].map(id=>({id:`condition-${id}`,label:'Condition',overlayIds:[id],previewKey:`preview-${id}`,issues:[],rules:[]}));
    const group={id:'region',label:'Mask group 1',position:{x:5,y:5},overlayIds:['a','b'],conditionIds:['condition-a','condition-b']};
    const valid=groups=>isMapScene({...scene(),overlays,states,maskConditions:conditions,maskGroups:groups});
    assert(valid([group]));
    const named={id:'place',kind:'label',label:'Old',position:{x:4,y:5},description:'',labelVariants:[{label:'New',condition:[{type:'constant',value:true}]}]};
    const namesOnly={id:'names',label:'Names',position:named.position,overlayIds:[],conditionIds:[],renameIds:['place']};
    const check=groups=>isMapScene({...scene(),overlays,states,maskConditions:conditions,maskGroups:groups,markers:[named]});
    assert(check([group,namesOnly])); assert(check([{...group,renameIds:['place']}]));
    for(const groups of [[group],[group,{...namesOnly,renameIds:[]}],[group,{...namesOnly,renameIds:['other']}],
        [{...group,renameIds:['place']},namesOnly],[group,{...namesOnly,conditionIds:['condition-a']}]]) assert(!check(groups));
    for(const invalid of [[],[group,group],[{...group,position:{x:NaN,y:0}}],[{...group,overlayIds:['a']}],
        [{...group,overlayIds:['a','a','b']}],[{...group,overlayIds:['a','missing']}],[{...group,conditionIds:['condition-a']}],
        [{...group,conditionIds:['condition-a','missing']}],[{...group,conditionIds:['condition-a','condition-a']}],
        [{...group,raw_area_id:51}]]) assert(!valid(invalid));
});
