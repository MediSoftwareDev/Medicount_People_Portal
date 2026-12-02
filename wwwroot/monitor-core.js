/* Pure, shared monitor query logic, also tested by Node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PPMonitor=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
    const groups=['Working','On break','Not punched in','Finished / leave'];
    function group(status){if(status==='Working')return groups[0];if(/break/i.test(status))return groups[1];if(status==='Not punched in')return groups[2];if(status==='Punched out'||status==='On leave')return groups[3];return 'Unknown';}
    function query(records,search='',filter='All'){
        const term=String(search).trim().toLowerCase(), counts=Object.fromEntries(groups.map(x=>[x,0]));
        const rows=records.filter(row=>{const g=group(row.status);if(g in counts)counts[g]++;return (filter==='All'||filter===g)&&[row.name,row.id,row.title].map(x=>String(x??'')).join(' ').toLowerCase().includes(term);});
        return {rows,counts,total:records.length};
    }
    return {groups,group,query};
});
