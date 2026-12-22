import React,{useCallback,useState} from 'react';
import { Text,View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow,PMLoading,PMError } from '../../../../components/project-manager/ProjectManagerUI';
import { pmApi,getProjectManagerUser } from '../../../../services/projectManagerService';

export default function ManagerProfile(){
 const [profile,setProfile]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{let data:any;try{data=await pmApi.getProfile()}catch{data=await getProjectManagerUser()}setProfile(data?.user||data);setError('')}catch(e:any){setError(e.message||'Unable to load profile')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const name=profile?.full_name||[profile?.first_name,profile?.last_name].filter(Boolean).join(' ')||profile?.username||'Project Manager';
 return <PMPage><PMHeader showBack title="My Profile" subtitle="Your ProjectHub account information."/>{loading?<PMLoading/>:!!error?<PMError message={error} retry={load}/>:<PMCard><View style={{width:68,height:68,borderRadius:24,backgroundColor:'#EDF4FF',alignItems:'center',justifyContent:'center',alignSelf:'center',marginBottom:12}}><Text style={{fontSize:24,fontWeight:'900',color:'#356AE6'}}>{name.split(' ').slice(0,2).map((x:string)=>x[0]).join('').toUpperCase()}</Text></View><Text style={{fontSize:19,fontWeight:'900',color:'#10264A',textAlign:'center'}}>{name}</Text><Text style={{fontSize:11,color:'#356AE6',fontWeight:'800',textAlign:'center',marginTop:5}}>PROJECT MANAGER</Text><PMRow title="Username" subtitle={profile?.username||'Not available'} icon="at-outline"/><PMRow title="Email" subtitle={profile?.email||'Not available'} icon="mail-outline"/><PMRow title="Phone" subtitle={profile?.phone_number||'Not provided'} icon="call-outline"/><PMRow title="Account role" subtitle={profile?.role||'PROJECT_MANAGER'} icon="shield-checkmark-outline"/></PMCard>}</PMPage>;
}


