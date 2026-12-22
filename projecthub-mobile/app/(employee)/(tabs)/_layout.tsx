import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { E } from '../../../components/employee/EmployeeUI';

const icons:Record<string,keyof typeof Ionicons.glyphMap>={
 dashboard:'grid-outline',projects:'briefcase-outline',tasks:'checkbox-outline',
 submissions:'cloud-upload-outline',more:'apps-outline'
};
export default function EmployeeTabs(){
 const insets=useSafeAreaInsets();
 return <Tabs screenOptions={({route})=>({
  headerShown:false,tabBarActiveTintColor:E.blue,tabBarInactiveTintColor:'#8795AA',
  tabBarHideOnKeyboard:true,tabBarLabelStyle:{fontSize:10,fontWeight:'700',marginTop:3},
  tabBarStyle:{height:64+insets.bottom,paddingTop:6,paddingBottom:Math.max(insets.bottom,6),backgroundColor:'#FFFFFF',borderTopColor:'#E7EDF6'},
  tabBarIcon:({color})=><Ionicons name={icons[route.name]||'ellipse-outline'} size={21} color={E.blue}/>
 })}>
  <Tabs.Screen name="dashboard" options={{title:'Home'}}/>
  <Tabs.Screen name="projects" options={{title:'My Projects'}}/>
  <Tabs.Screen name="tasks" options={{title:'My Tasks'}}/>
  <Tabs.Screen name="submissions" options={{title:'Submissions'}}/>
  <Tabs.Screen name="more" options={{title:'More'}}/>
  <Tabs.Screen name="submit-work" options={{href:null}}/>
 </Tabs>;
}
