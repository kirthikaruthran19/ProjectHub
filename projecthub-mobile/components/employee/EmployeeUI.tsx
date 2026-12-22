import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export const E = {
  navy:'#10264A', blue:'#356AE6', blue2:'#5D8BFA', pale:'#EDF4FF',
  canvas:'#F5F8FE', white:'#FFFFFF', text:'#172B4D', muted:'#71819B',
  border:'#E4EBF5', green:'#159A73', greenBg:'#E8F7F1',
  amber:'#C98719', amberBg:'#FFF5E2', red:'#D64B5B', redBg:'#FFF0F1',
  purple:'#7657C8', purpleBg:'#F1EDFF',
};

export function EPage({children}:{children:React.ReactNode}) {
  return <SafeAreaView style={s.safe} edges={['top','left','right']}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView></SafeAreaView>;
}
export function EHeader({title,subtitle,back=false,right}:{title:string;subtitle?:string;back?:boolean;right?:React.ReactNode}) {
  const router=useRouter();
  return <View style={s.header}>
    {back&&<Pressable onPress={()=>router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={s.back}><Ionicons name="arrow-back" size={21} color={E.navy}/></Pressable>}
    <View style={{flex:1}}><Text style={s.eyebrow}>PROJECTHUB · EMPLOYEE WORKSPACE</Text><Text style={s.title}>{title}</Text>{!!subtitle&&<Text style={s.subtitle}>{subtitle}</Text>}</View>{right}
  </View>;
}
export function ECard({children,style}:{children:React.ReactNode;style?:any}) { return <View style={[s.card,style]}>{children}</View>; }
export function ESection({title,action,onAction}:{title:string;action?:string;onAction?:()=>void}) { return <View style={s.section}><Text style={s.sectionTitle}>{title}</Text>{!!action&&<Pressable onPress={onAction}><Text style={s.action}>{action}</Text></Pressable>}</View>; }
export function EStat({title,value,icon,tone='blue',hint}:{title:string;value:string|number;icon:keyof typeof Ionicons.glyphMap;tone?:'blue'|'green'|'amber'|'purple';hint?:string}) {
 const c={blue:[E.pale,E.blue],green:[E.greenBg,E.green],amber:[E.amberBg,E.amber],purple:[E.purpleBg,E.purple]}[tone];
 return <View style={s.stat}><View style={[s.statIcon,{backgroundColor:c[0]}]}><Ionicons name={icon} size={19} color={c[1]}/></View><Text style={s.statValue}>{value}</Text><Text style={s.statTitle}>{title}</Text>{!!hint&&<Text style={s.hint}>{hint}</Text>}</View>;
}
export function ERow({title,subtitle,icon='briefcase-outline',right,onPress}:{title:string;subtitle?:string;icon?:keyof typeof Ionicons.glyphMap;right?:React.ReactNode;onPress?:()=>void}) {
 return <Pressable disabled={!onPress} onPress={onPress} style={s.row}><View style={s.rowIcon}><Ionicons name={icon} size={19} color={E.blue}/></View><View style={{flex:1}}><Text style={s.rowTitle}>{title}</Text>{!!subtitle&&<Text style={s.rowSub}>{subtitle}</Text>}</View>{right||(onPress?<Ionicons name="chevron-forward" size={17} color="#9AA8BC"/>:null)}</Pressable>;
}
export function EButton({title,onPress,disabled=false,secondary=false,icon}:{title:string;onPress:()=>void;disabled?:boolean;secondary?:boolean;icon?:keyof typeof Ionicons.glyphMap}) {
 return <Pressable disabled={disabled} onPress={onPress} style={[s.button,secondary&&s.buttonSecondary,disabled&&{opacity:.5}]}>{!!icon&&<Ionicons name={icon} size={17} color={secondary?E.blue:'#FFFFFF'}/>}<Text style={[s.buttonText,secondary&&{color:E.blue}]}>{title}</Text></Pressable>;
}
export function EInput(props:TextInputProps) { return <TextInput placeholderTextColor="#9AA8BC" {...props} style={[s.input,props.style]}/>; }
export function EBadge({value}:{value?:string}) {
 const v=(value||'UNKNOWN').toUpperCase(); const color=['ACTIVE','COMPLETED','APPROVED','SUBMITTED'].includes(v)?E.green:['ON_HOLD','PLANNING','PENDING','IN_REVIEW','DRAFT','UNDER_REVIEW'].includes(v)?E.amber:['CANCELLED','BLOCKED','OVERDUE','REJECTED','REVISION_REQUIRED'].includes(v)?E.red:E.blue;
 return <View style={[s.badge,{backgroundColor:color+'18'}]}><Text style={[s.badgeText,{color}]}>{v.replaceAll('_',' ')}</Text></View>;
}
export function ELoading(){return <View style={{padding:36,alignItems:'center'}}><ActivityIndicator color={E.blue} size="large"/><Text style={{color:E.muted,marginTop:12}}>Loading your workspace…</Text></View>;}
export function EError({message,retry}:{message:string;retry?:()=>void}){return <ECard><Text style={{color:E.red,fontWeight:'800'}}>Unable to load data</Text><Text style={{color:E.muted,marginTop:6}}>{message}</Text>{!!retry&&<EButton title="Try again" onPress={retry} secondary/>}</ECard>;}
export function EEmpty({message}:{message:string}){return <View style={{padding:25,alignItems:'center'}}><Ionicons name="file-tray-outline" size={32} color={E.blue}/><Text style={{color:E.muted,textAlign:'center',marginTop:10}}>{message}</Text></View>;}
export const eDate=(v?:string|null)=>v?new Date(v+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}):'Not set';
export const eMoney=(v:any)=>Number(v||0).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:E.canvas},page:{padding:18,paddingBottom:34,gap:15},
 header:{flexDirection:'row',alignItems:'center',gap:11},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.35,color:E.blue,marginBottom:5},title:{fontSize:27,lineHeight:33,fontWeight:'900',color:E.navy},subtitle:{fontSize:12,lineHeight:18,color:E.muted,marginTop:4},
 back:{width:40,height:40,borderRadius:13,backgroundColor:E.pale,alignItems:'center',justifyContent:'center'},
 card:{backgroundColor:E.white,borderRadius:20,padding:15,borderWidth:1,borderColor:'#E8EEF7',shadowColor:'#1B3765',shadowOpacity:.05,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:2},
 section:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},sectionTitle:{fontSize:16,fontWeight:'900',color:E.navy},action:{fontSize:12,fontWeight:'800',color:E.blue},
 stat:{width:'48%',backgroundColor:E.white,borderRadius:18,padding:14,borderWidth:1,borderColor:'#E8EEF7',minHeight:120},statIcon:{width:38,height:38,borderRadius:13,alignItems:'center',justifyContent:'center',marginBottom:9},statValue:{fontSize:24,fontWeight:'900',color:E.navy},statTitle:{fontSize:12,fontWeight:'800',color:E.navy,marginTop:2},hint:{fontSize:10,color:E.muted,marginTop:4},
 row:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#EEF2F8'},rowIcon:{width:38,height:38,borderRadius:13,backgroundColor:E.pale,alignItems:'center',justifyContent:'center'},rowTitle:{fontSize:13,fontWeight:'800',color:E.navy},rowSub:{fontSize:11,color:E.muted,marginTop:4,lineHeight:16},
 button:{minHeight:44,borderRadius:13,backgroundColor:E.blue,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:15,marginTop:8},buttonSecondary:{backgroundColor:E.pale,borderWidth:1,borderColor:'#DCE8FC'},buttonText:{color:'#FFFFFF',fontWeight:'800',fontSize:12},
 input:{minHeight:46,borderRadius:12,borderWidth:1,borderColor:E.border,backgroundColor:'#FFFFFF',paddingHorizontal:13,color:E.text,fontSize:13,marginTop:7},
 badge:{alignSelf:'flex-start',borderRadius:20,paddingHorizontal:9,paddingVertical:5},badgeText:{fontSize:9,fontWeight:'900',letterSpacing:.3},
});
