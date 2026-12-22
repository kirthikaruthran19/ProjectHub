import React,{useCallback,useState} from 'react';
import { Text,View } from 'react-native';
import { useFocusEffect,useRouter } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow,PMBadge,PMLoading,PMError,PMEmpty,PMInput,PMSection,dateLabel } from '../../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../../services/projectManagerService';

export default function ManagerProjects(){
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[search,setSearch]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(listOf(await pmApi.getProjects()));setError('')}catch(e:any){setError(e.message||'Unable to load projects')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const filtered=items.filter(p=>`${p.project_name} ${p.project_code} ${p.client_name||''}`.toLowerCase().includes(search.toLowerCase()));
 return <PMPage><PMHeader title="My Projects" subtitle="Projects assigned to your Project Manager account."/><PMInput value={search} onChangeText={setSearch} placeholder="Search project, code or client"/><PMSection title={`${filtered.length} projects`}/>{loading?<PMLoading/>:!!error?<PMError message={error} retry={load}/>:<PMCard>{filtered.map(p=><PMRow key={p.id} title={p.project_name} subtitle={`${p.project_code} · ${p.client_name||'Client not set'} · Due ${dateLabel(p.end_date)}`} icon="briefcase-outline" right={<View style={{alignItems:'flex-end',gap:5}}><PMBadge value={p.status}/><Text style={{fontSize:10,color:'#71819B',fontWeight:'800'}}>{p.progress||0}%</Text></View>}/>)}{!filtered.length&&<PMEmpty message="No matching projects found."/>}</PMCard>}</PMPage>;
}
