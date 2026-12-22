import React from 'react';
import { useRouter } from 'expo-router';
import { EPage,EHeader,ECard,ERow } from '../../../../components/employee/EmployeeUI';
export default function EmployeeMore(){
 const router=useRouter();
 return <EPage><EHeader title="More" subtitle="Personal tools, time tracking and account settings."/>
 <ECard>
  <ERow title="Timesheets" subtitle="Log work hours and submit your time entries" icon="time-outline" onPress={()=>router.push('/(employee)/(tabs)/more/timesheets' as any)}/>
  <ERow title="Notifications" subtitle="Task assignments and project updates" icon="notifications-outline" onPress={()=>router.push('/(employee)/(tabs)/more/notifications' as any)}/>
  <ERow title="My Profile" subtitle="View your employee account information" icon="person-circle-outline" onPress={()=>router.push('/(employee)/(tabs)/more/profile' as any)}/>
 </ECard></EPage>;
}
