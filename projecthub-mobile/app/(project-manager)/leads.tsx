import React,{useCallback,useState} from 'react';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow,PMLoading,PMError,PMEmpty,PMInput,PMSection } from '../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../services/projectManagerService';

export default function ProjectLeads(){
 const [items,setItems]=useState<any[]>([]),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(listOf(await pmApi.getLeads()));setError('')}catch(e:any){setError(e.message||'Unable to load Project Leads')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const filtered=items.filter(x=>`${x.full_name||''} ${x.username||''} ${x.email||''}`.toLowerCase().includes(search.toLowerCase()));
 return <PMPage><PMHeader showBack title="Project Leads" subtitle="View active Project Leads available for allocation."/><PMInput placeholder="Search name or email" value={search} onChangeText={setSearch}/><PMSection title={`${filtered.length} Project Leads`}/>{loading?<PMLoading/>:!!error?<PMError message={error} retry={load}/>:<PMCard>{filtered.map(l=><PMRow key={l.id} title={l.full_name||l.name||l.username||`Project Lead #${l.id}`} subtitle={`${l.email||'No email'} Â· ${l.username||''}`} icon="person-circle-outline" />)}{!filtered.length&&<PMEmpty message="No Project Leads match your search."/>}</PMCard>}</PMPage>;
}

