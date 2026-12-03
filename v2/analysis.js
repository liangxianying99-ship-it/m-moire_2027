const strategyGroups=['保留类','替代类'];

function countedStrategy(term,key){
 const primary=term[key+'Primary'];
 if(term[key+'AnnotationStatus']!=='已标注'||term[key+'AlignmentReview']==='待复核'||
    !term[key+'StrategyReason']?.trim()||!term[key+'StrategyCodes']?.includes(primary))return null;
 return AIXELA.find(([id])=>id===primary)||null;
}

function analysisRows(){
 const distribution=[['文化分类','译本','统计层级','策略','词条总数','纳入数','未纳入数','命中数','占纳入数比例（%）']];
 const pairs=[['文化分类','词条总数','双边纳入数','未配对数','GPT 保留／程译保留','GPT 保留／程译替代','GPT 替代／程译保留','GPT 替代／程译替代','同一具体主策略','不同具体主策略']];
 const categories=[...new Set(state.terms.map(t=>t.category))];
 const percent=(count,total)=>total?(100*count/total).toFixed(1):'';
 for(const category of ['总体',...categories]){
  const terms=category==='总体'?state.terms:state.terms.filter(t=>t.category===category);
  const coded=terms.map(term=>translationKeys.map(key=>countedStrategy(term,key)));
  for(const [index,[,label]] of translations.entries()){
   const eligible=coded.map(row=>row[index]).filter(Boolean);
   for(const [level,labels,field] of [['大类',strategyGroups,1],['具体策略',AIXELA.map(s=>s[2]),2]]){
    for(const name of labels){
     const count=eligible.filter(strategy=>strategy[field]===name).length;
     distribution.push([category,label,level,name,terms.length,eligible.length,terms.length-eligible.length,count,percent(count,eligible.length)]);
    }
   }
  }
  const paired=coded.filter(([gpt,human])=>gpt&&human);
  const cells=strategyGroups.flatMap(gptGroup=>strategyGroups.map(humanGroup=>
   paired.filter(([gpt,human])=>gpt[1]===gptGroup&&human[1]===humanGroup).length));
  const sameStrategy=paired.filter(([gpt,human])=>gpt[0]===human[0]).length;
  pairs.push([category,terms.length,paired.length,terms.length-paired.length,...cells,sameStrategy,paired.length-sameStrategy]);
 }
 return {distribution,pairs};
}

function analysisTable(rows){
 const [head,...body]=rows;
 return '<div class="card table-wrap"><table><thead><tr>'+head.map(value=>'<th>'+esc(value)+'</th>').join('')+
  '</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map(value=>'<td>'+esc(value===''?'—':value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function renderAnalysis(){
 const {distribution,pairs}=analysisRows();
 const overall=distribution.filter(row=>row[0]==='总体');
 const gpt=overall.filter(row=>row[1]==='GPT');
 const [,total,paired,,bothKeep,gptKeep,gptReplace,bothReplace]=pairs[1];
 const eligible=gpt[0][5];
 const max=Math.max(...gpt.slice(2).map(row=>row[7]));
 const mostFrequent=gpt.slice(2).filter(row=>row[7]===max).map(row=>esc(row[3])).join('、');
 const sampleText=eligible
  ? `GPT 已纳入 ${eligible}/${total} 项。保留类 ${gpt[0][7]} 项（${gpt[0][8]}%），替代类 ${gpt[1][7]} 项（${gpt[1][8]}%）。最常见的具体主策略为 ${mostFrequent}（各 ${max} 项）。`
  : '目前没有符合口径的 GPT 标注，暂无法判断这批译文的翻译倾向。';
 const pairedText=paired
  ? `双边可配对 ${paired}/${total} 项。GPT 与程译同属保留类 ${bothKeep} 项、同属替代类 ${bothReplace} 项。GPT 保留而程译替代 ${gptKeep} 项，GPT 替代而程译保留 ${gptReplace} 项。`
  : '目前没有双边均符合口径的配对词条。';
 const comparisons=state.terms.filter(term=>term.comparison?.trim());
 $('#app').innerHTML=heading('GPT 翻译倾向','按 Aixélá 主策略观测 GPT 译文，并与程译逐项比较。',
  '<button class="primary" onclick="exportWorkbook()">↓ 导出双译本统计 Excel</button>')+
  `<div class="hint green"><p>${sampleText}</p><p>${pairedText}</p></div>
   <p>每个词条编号在每个译本中最多计一次。纳入已标注且有有效主策略和标注依据的记录，排除待复核项。比例以相应译本及分类的纳入数为分母。配对统计限同一编号双边均纳入的词条。</p>
   <p>频数描述当前语料。解释文化重构差异时，请结合原文语境、译例、标注依据和 GPT 的实际生成条件。</p>
   <h2>总体与五类策略分布</h2>${analysisTable([distribution[0],...distribution.filter(row=>row[2]==='大类')])}
   <details><summary>查看 11 项具体主策略</summary>${analysisTable([distribution[0],...distribution.filter(row=>row[2]==='具体策略')])}</details>
   <h2>双译本配对差异</h2>${analysisTable(pairs)}
   <h2>词条文化重构比较</h2>${comparisons.length?analysisTable([['分类','原序号','中文原文','GPT 译文','程译','比较记录'],
    ...comparisons.map(term=>[term.category,term.number,term.word,term.gpt,term.human,term.comparison])]):'<p>在词条编辑页保存逐项比较记录后，可在此集中查看。</p>'}`;
}
