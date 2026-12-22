import React,{useCallback,useState} from 'react';
import { Text,View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { EPage,EHeader,ECard,ERow,ELoading,EError } from '../../../../components/employee/EmployeeUI';
import { employeeApi,getEmployeeUser } from '../../../../services/employeeDashboardService';
export default function EmployeeProfile(){
 const [profile,setProfile]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=useCallback(async()=>{setLoading(true);try{const [p,u]=await Promise.all([employeeApi.getProfile(),getEmployeeUser()]);setProfile(p?.user||p||u);setError('')}catch(e:any){const u=await getEmployeeUser();setProfile(u);setError(e.message||'Showing locally saved profile details.')}finally{setLoading(false)}},[]);
 useFocusEffect(useCallback(()=>{load()},[load]));
 const name=profile?.full_name||[profile?.first_name,profile?.last_name].filter(Boolean).join(' ')||profile?.username||'Employee';
 return <EPage><EHeader title="My Profile" subtitle="Your ProjectHub employee account." back/>{loading?<ELoading/>:<><ECard><View style={{width:68,height:68,borderRadius:24,backgroundColor:'#EDF4FF',alignItems:'center',justifyContent:'center',alignSelf:'center',marginBottom:12}}><Text style={{fontSize:24,fontWeight:'900',color:'#356AE6'}}>{name.split(' ').slice(0,2).map((x:string)=>x[0]).join('').toUpperCase()}</Text></View><Text style={{fontSize:19,fontWeight:'900',color:'#10264A',textAlign:'center'}}>{name}</Text><Text style={{fontSize:11,color:'#356AE6',fontWeight:'800',textAlign:'center',marginTop:5}}>EMPLOYEE</Text><ERow title="Username" subtitle={profile?.username||'Not available'} icon="at-outline"/><ERow title="Email" subtitle={profile?.email||'Not available'} icon="mail-outline"/><ERow title="Phone" subtitle={profile?.phone_number||'Not provided'} icon="call-outline"/><ERow title="Role" subtitle={profile?.role||'EMPLOYEE'} icon="shield-checkmark-outline"/></ECard>{!!error&&<EError message={error}/>}</>}</EPage>;
}
