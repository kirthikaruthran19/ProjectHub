import React from 'react';
import { useRouter } from 'expo-router';
import { PMPage,PMHeader,PMCard,PMRow } from '../../../../components/project-manager/ProjectManagerUI';

export default function ManagerMore(){
 const router=useRouter();
 return <PMPage><PMHeader title="More" subtitle="Project Manager tools and account settings."/>
 <PMCard><PMRow title="Project Leads" subtitle="View Project Leads available for allocation" icon="people-outline" onPress={()=>router.push('/(project-manager)/(tabs)/more/leads' as any)}/><PMRow title="Clients" subtitle="Client directory and project relationships" icon="business-outline" onPress={()=>router.push('/(project-manager)/(tabs)/more/clients' as any)}/><PMRow title="Budget & Timeline" subtitle="Review budgets, dates and progress" icon="wallet-outline" onPress={()=>router.push('/(project-manager)/(tabs)/more/budget' as any)}/><PMRow title="Notifications" subtitle="Project updates and important alerts" icon="notifications-outline" onPress={()=>router.push('/(project-manager)/(tabs)/more/notifications' as any)}/><PMRow title="My Profile" subtitle="Personal account details" icon="person-circle-outline" onPress={()=>router.push('/(project-manager)/(tabs)/more/profile' as any)}/></PMCard>
 </PMPage>;
}



