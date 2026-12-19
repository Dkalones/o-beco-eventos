
const STATUSES = [
  "pre_reserva",
  "aguardando_sinal",
  "confirmada",
  "concluida",
  "cancelada",
  "bloqueada",
];

const BLOCKING = ["pre_reserva", "aguardando_sinal", "confirmada", "concluida", "bloqueada"];

const toMinutes = (time) => {
  const [h, m] = String(time || "0:0").slice(0, 5).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const overlaps = (a, b, bufferHours) => {
  const buffer = Math.max(0, Number(bufferHours) || 0) * 60;
  return (
    toMinutes(a.start_time) < toMinutes(b.end_time) + buffer &&
    toMinutes(b.start_time) - buffer < toMinutes(a.end_time)
  );
};

// Creates or updates a reservation, refusing overlaps in the same space and
// respecting the space capacity and the clean-up interval between events.
import db from "@/api/base44Client";

export async function saveReservation({data}) {
  const space=await db.entities.Space.get(data.space_id); if(!space)return {ok:false,error:"Espaço não encontrado."};
  const guests=Number(data.guests)||0; if(space.capacity&&guests>space.capacity)return {ok:false,error:`${space.name} comporta até ${space.capacity} convidados.`};
  if(BLOCKING.includes(data.status)){const sameDay=await db.entities.Reservation.filter({space_id:data.space_id,date:data.date},{limit:500});const conflict=sameDay.find(item=>item.id!==data.id&&BLOCKING.includes(item.status)&&overlaps(data,item,space.buffer_hours));if(conflict)return {ok:false,conflict:true,error:`Conflito de agenda: "${conflict.title}" já ocupa ${space.name} neste horário.`};}
  const payload={title:data.title,event_type:data.event_type||"Outro",space_id:data.space_id,space_name:space.name,client_id:data.client_id||"",client_name:data.client_name||"",client_phone:data.client_phone||"",date:data.date,start_time:data.start_time,end_time:data.end_time,guests,status:data.status,services:data.services||[],price:Number(data.price)||0,due_date:data.due_date||"",margin:Number(data.margin)||0,notes:data.notes||""};
  const reservation=data.id?await db.entities.Reservation.update(data.id,payload):await db.entities.Reservation.create(payload);return {ok:true,reservation};
}
export async function listTeam(){const users=await db.entities.User.list();return users.map(({id,full_name,username,role,team_access})=>({id,full_name:full_name||"",username:username||"",role:role||"user",team_access:team_access===true}));}
export async function setTeamAccess({data}){const current=await db.auth.me();if(current?.role!=="admin")throw new Error("Apenas o administrador pode alterar acessos.");if(data.id===current.id)return {ok:false,error:"Você não pode alterar o seu próprio acesso."};const target=await db.entities.User.get(data.id);if(!target)return {ok:false,error:"Usuário não encontrado."};if(target.role==="admin")return {ok:false,error:"Administradores já têm acesso total."};await db.entities.User.update(data.id,{team_access:data.team_access});return {ok:true};}
export async function sendPaymentReminders(){return {ok:false,sent:0,alerts:0,error:"Envio de e-mails indisponível sem um serviço externo de e-mail."};}

