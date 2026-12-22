import React from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export const PM = {
  navy: '#10264A', blue: '#356AE6', blue2: '#5D8BFA', pale: '#EDF4FF',
  canvas: '#F5F8FE', white: '#FFFFFF', text: '#172B4D', muted: '#71819B',
  border: '#E4EBF5', green: '#159A73', greenBg: '#E8F7F1',
  amber: '#C98719', amberBg: '#FFF5E2', red: '#D64B5B', redBg: '#FFF0F1',
  purple: '#7657C8', purpleBg: '#F1EDFF',
};

export function PMPage({ children }: { children: React.ReactNode }) {
  return <SafeAreaView style={s.safe} edges={['top','left','right']}><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView></SafeAreaView>;
}
export function PMHeader({ title, subtitle, right, showBack = false }: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBack?: boolean;
}) {
  const router = useRouter();

  return (
    <View style={s.header}>
      {showBack && (
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: '#EDF4FF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="arrow-back" size={21} color={PM.navy} />
        </Pressable>
      )}

      <View style={{ flex: 1 }}>
        <Text style={s.eyebrow}>PROJECTHUB · PROJECT MANAGER</Text>
        <Text style={s.title}>{title}</Text>
        {!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
      </View>

      {right}
    </View>
  );
}
export function PMCard({ children, style }: { children: React.ReactNode; style?: any }) { return <View style={[s.card,style]}>{children}</View>; }
export function PMSection({ title, action, onAction }: { title: string; action?: string; onAction?:()=>void }) { return <View style={s.section}><Text style={s.sectionTitle}>{title}</Text>{!!action && <Pressable onPress={onAction}><Text style={s.action}>{action}</Text></Pressable>}</View>; }
export function PMStat({ title, value, icon, tone='blue', hint }: { title:string; value:string|number; icon:keyof typeof Ionicons.glyphMap; tone?:'blue'|'green'|'amber'|'purple'; hint?:string }) {
 const colors = {blue:[PM.pale,PM.blue],green:[PM.greenBg,PM.green],amber:[PM.amberBg,PM.amber],purple:[PM.purpleBg,PM.purple]}[tone];
 return <View style={s.stat}><View style={[s.statIcon,{backgroundColor:colors[0]}]}><Ionicons name={icon} size={19} color={colors[1]}/></View><Text style={s.statValue}>{value}</Text><Text style={s.statTitle}>{title}</Text>{!!hint&&<Text style={s.hint}>{hint}</Text>}</View>;
}
export function PMRow({ title, subtitle, icon='briefcase-outline', right, onPress }: { title:string; subtitle?:string; icon?:keyof typeof Ionicons.glyphMap; right?:React.ReactNode; onPress?:()=>void }) {
 return <Pressable disabled={!onPress} onPress={onPress} style={s.row}><View style={s.rowIcon}><Ionicons name={icon} size={19} color={PM.blue}/></View><View style={{flex:1}}><Text style={s.rowTitle}>{title}</Text>{!!subtitle&&<Text style={s.rowSub}>{subtitle}</Text>}</View>{right || (onPress?<Ionicons name="chevron-forward" size={17} color="#9AA8BC"/>:null)}</Pressable>;
}
export function PMButton({ title, onPress, disabled=false, secondary=false, icon }: { title:string; onPress:()=>void; disabled?:boolean; secondary?:boolean; icon?:keyof typeof Ionicons.glyphMap }) {
 return <Pressable disabled={disabled} onPress={onPress} style={[s.button,secondary&&s.buttonSecondary,disabled&&{opacity:.5}]}>{!!icon&&<Ionicons name={icon} size={17} color={secondary?PM.blue:'#FFFFFF'}/>}<Text style={[s.buttonText,secondary&&{color:PM.blue}]}>{title}</Text></Pressable>;
}
export function PMInput(props: TextInputProps) { return <TextInput placeholderTextColor="#9AA8BC" {...props} style={[s.input,props.style]}/>; }
export function PMBadge({ value }: { value?:string }) {
 const v=(value||'UNKNOWN').toUpperCase(); const color=['ACTIVE','COMPLETED','APPROVED'].includes(v)?PM.green:['ON_HOLD','PLANNING','PENDING','IN_REVIEW'].includes(v)?PM.amber:['CANCELLED','BLOCKED','OVERDUE'].includes(v)?PM.red:PM.blue;
 return <View style={[s.badge,{backgroundColor:color+'18'}]}><Text style={[s.badgeText,{color}]}>{v.replaceAll('_',' ')}</Text></View>;
}
export function PMLoading() { return <View style={{padding:40,alignItems:'center'}}><ActivityIndicator color={PM.blue} size="large"/><Text style={{color:PM.muted,marginTop:12}}>Loading Project Manager workspaceâ€¦</Text></View>; }
export function PMError({ message, retry }: {message:string;retry?:()=>void}) { return <PMCard><Text style={{color:PM.red,fontWeight:'800'}}>Unable to load data</Text><Text style={{color:PM.muted,marginTop:6}}>{message}</Text>{!!retry&&<PMButton title="Try again" onPress={retry} secondary/>}</PMCard>; }
export function PMEmpty({ message }: {message:string}) { return <View style={{padding:24,alignItems:'center'}}><Ionicons name="file-tray-outline" size={32} color={PM.blue}/><Text style={{color:PM.muted,textAlign:'center',marginTop:10}}>{message}</Text></View>; }
export function money(value:any) { const n=Number(value||0); return n.toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}); }
export function dateLabel(value?:string) { if(!value)return 'Not set'; const d=new Date(value); return Number.isNaN(d.getTime())?value:d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:PM.canvas},page:{padding:18,paddingBottom:32,gap:16},
 header:{flexDirection:'row',alignItems:'center',gap:12},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.4,color:PM.blue,marginBottom:5},title:{fontSize:27,lineHeight:33,fontWeight:'900',color:PM.navy},subtitle:{fontSize:12,lineHeight:18,color:PM.muted,marginTop:4},
 card:{backgroundColor:PM.white,borderRadius:20,padding:15,borderWidth:1,borderColor:'#E8EEF7',shadowColor:'#1B3765',shadowOpacity:.05,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:2},
 section:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},sectionTitle:{fontSize:16,fontWeight:'900',color:PM.navy},action:{color:PM.blue,fontWeight:'800',fontSize:12},
 stat:{width:'48%',backgroundColor:PM.white,borderRadius:18,padding:14,borderWidth:1,borderColor:'#E8EEF7',minHeight:132},statIcon:{width:38,height:38,borderRadius:13,alignItems:'center',justifyContent:'center',marginBottom:10},statValue:{fontSize:25,fontWeight:'900',color:PM.navy},statTitle:{fontSize:12,fontWeight:'800',color:PM.navy,marginTop:2},hint:{fontSize:10,color:PM.muted,marginTop:4},
 row:{flexDirection:'row',alignItems:'center',gap:11,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#EEF2F8'},rowIcon:{width:38,height:38,borderRadius:13,backgroundColor:PM.pale,alignItems:'center',justifyContent:'center'},rowTitle:{fontSize:13,fontWeight:'800',color:PM.navy},rowSub:{fontSize:11,color:PM.muted,marginTop:4},
 button:{minHeight:44,borderRadius:13,backgroundColor:PM.blue,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingHorizontal:15,marginTop:8},buttonSecondary:{backgroundColor:PM.pale,borderWidth:1,borderColor:'#DCE8FC'},buttonText:{color:'#FFFFFF',fontWeight:'800',fontSize:12},
 input:{minHeight:46,borderRadius:12,borderWidth:1,borderColor:PM.border,backgroundColor:'#FFFFFF',paddingHorizontal:13,color:PM.text,fontSize:13,marginTop:7},badge:{alignSelf:'flex-start',borderRadius:20,paddingHorizontal:9,paddingVertical:5},badgeText:{fontSize:9,fontWeight:'900',letterSpacing:.3},
});


