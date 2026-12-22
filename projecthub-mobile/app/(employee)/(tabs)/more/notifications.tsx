import React,{useCallback,useState} from 'react';
import { Alert,Platform,Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { EPage,EHeader,ECard,ERow,EBadge,EButton,ELoading,EError,EEmpty,ESection,eDate } from '../../../../components/employee/EmployeeUI';
import { employeeApi,normalizeList } from '../../../../services/employeeDashboardService';
function notify(t:string,m:string){if(Platform.OS==='web')window.alert(`${t}\n\n${m}`);else Alert.alert(t,m);}
export default function EmployeeNotifications(){
 const [items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{setItems(normalizeList(await employeeApi.getNotifications()));setError('')}catch(e:any){setError(e.message||'Unable to load notifications')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const mark=async(id:number)=>{try{await employeeApi.markRead(id);await load()}catch(e:any){notify('Unable to update',e.message||'Please try again.')}}
 const markAll=async()=>{try{await employeeApi.markAllRead();await load()}catch(e:any){notify('Unable to update',e.message||'Please try again.')}}
 return <EPage><EHeader title="Notifications" subtitle="Your personal task and project updates." back/><EButton title="Mark all as read" secondary icon="checkmark-done-outline" onPress={markAll}/><ESection title="Recent notifications"/>{loading?<ELoading/>:!!error?<EError message={error} retry={load}/>:<ECard>{items.map(n=><ERow key={n.id} title={n.title} subtitle={`${n.message||''}\n${eDate((n.created_at||'').slice(0,10))}`} icon="notifications-outline" right={n.is_read?<EBadge value="READ"/>:<Text onPress={()=>mark(Number(n.id))} style={{color:'#356AE6',fontSize:10,fontWeight:'900'}}>MARK READ</Text>}/>)}{!items.length&&<EEmpty message="You're all caught up. No notifications available."/>}</ECard>}</EPage>;
}
