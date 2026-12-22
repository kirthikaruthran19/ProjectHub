import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow,PMBadge,PMButton,PMLoading,PMError,PMEmpty,PMSection,dateLabel } from '../../../../components/project-manager/ProjectManagerUI';
import { pmApi,listOf } from '../../../../services/projectManagerService';

function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function ManagerNotifications(){
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{const response=await pmApi.getNotifications();setItems(listOf(response));setError('')}catch(e:any){setError(e.message||'Unable to load notifications')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const markOne=async(id:number)=>{try{await pmApi.markRead(id);await load()}catch(e:any){notify('Unable to update',e.message||'Please try again')}};
 const markAll=async()=>{try{await pmApi.markAllRead();await load()}catch(e:any){notify('Unable to update',e.message||'Please try again')}};
 return <PMPage><PMHeader showBack title="Notifications" subtitle="Project updates, assignments and alerts."/><PMButton title="Mark all as read" secondary icon="checkmark-done-outline" onPress={markAll}/><PMSection title="Recent notifications"/>{loading?<PMLoading/>:!!error?<PMError message={error} retry={load}/>:<PMCard>{items.map(n=><PMRow key={n.id} title={n.title} subtitle={`${n.message||''}\n${dateLabel(n.created_at)}`} icon="notifications-outline" right={n.is_read?<PMBadge value="READ"/>:<PMButton title="Mark read" onPress={()=>markOne(Number(n.id))}/>}/ >)}{!items.length&&<PMEmpty message="You're all caught up. No notifications available."/>}</PMCard>}</PMPage>;
}


