import React,{useCallback,useState} from 'react';
import { useFocusEffect } from 'expo-router';
import { EPage,EHeader,ECard,ERow,EBadge,EInput,ELoading,EError,EEmpty,ESection,eDate } from '../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList } from '../../../services/employeeDashboardService';
export default function EmployeeProjects(){
 const [items,setItems]=useState<any[]>([]),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(normalizeList(await employeeApi.getProjects()));setError('')}catch(e:any){setError(e.message||'Unable to load projects')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const filtered=items.filter(p=>`${p.project_name} ${p.project_code} ${p.client_name||''}`.toLowerCase().includes(search.toLowerCase()));
 return <EPage><EHeader title="My Projects" subtitle="Projects connected to your assigned work."/><EInput value={search} onChangeText={setSearch} placeholder="Search project or client"/><ESection title={`${filtered.length} projects`}/>{loading?<ELoading/>:!!error?<EError message={error} retry={load}/>:<ECard>{filtered.map(p=><ERow key={p.id} title={p.project_name} subtitle={`${p.project_code} · ${p.client_name||'Client'} · ${eDate(p.start_date)} – ${eDate(p.end_date)}`} icon="briefcase-outline" right={<EBadge value={p.status}/>}/>)}{!filtered.length&&<EEmpty message="No assigned projects found."/>}</ECard>}</EPage>;
}
