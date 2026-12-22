import React,{useCallback,useState} from 'react';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow,PMBadge,PMLoading,PMError,PMEmpty,PMInput,PMSection } from '../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../services/projectManagerService';

export default function ManagerClients(){
 const [items,setItems]=useState<any[]>([]),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(listOf(await pmApi.getClients()));setError('')}catch(e:any){setError(e.message||'Unable to load clients')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const filtered=items.filter(c=>`${c.company_name} ${c.client_code} ${c.contact_person||''}`.toLowerCase().includes(search.toLowerCase()));
 return <PMPage><PMHeader showBack title="Clients" subtitle="Client directory and associated project relationships."/><PMInput placeholder="Search company, code or contact" value={search} onChangeText={setSearch}/><PMSection title={`${filtered.length} clients`}/>{loading?<PMLoading/>:!!error?<PMError message={error} retry={load}/>:<PMCard>{filtered.map(c=><PMRow key={c.id} title={c.company_name} subtitle={`${c.client_code} Â· ${c.contact_person||'Contact not set'} Â· ${c.email||'No email'}`} icon="business-outline" right={<PMBadge value={c.status}/>}/>)}{!filtered.length&&<PMEmpty message="No matching clients found."/>}</PMCard>}</PMPage>;
}

