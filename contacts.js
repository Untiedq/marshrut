"use strict";

function renderContacts() {
    const list = $("workList");
    list.replaceChildren();
    const search = $("workSearch").value.trim().toLowerCase();
    for (const contact of state.contacts) {
        if (![contact.name,contact.role,contact.phone].join(" ").toLowerCase().includes(search)) continue;
        const row = document.createElement("article");
        row.className="work-contact";
        const title=document.createElement("strong");
        title.textContent=contact.name;
        const role=document.createElement("div");
        role.textContent=contact.role;
        const call=document.createElement("a");
        call.href="tel:"+phoneTarget(contact.phone);
        call.textContent=contact.phone;
        const edit=document.createElement("button");
        edit.type="button";
        edit.className="mini-btn";
        edit.textContent=tr("Изменить");
        edit.onclick=()=>editContact(contact);
        row.append(title,role,call,edit);
        list.append(row);
    }
    $("workEmpty").hidden=!!list.children.length;
}
let editingContact;
function editContact(contact) {
    editingContact=contact;
    $("workName").value=contact?.name || "";
    $("workRole").value=contact?.role || "";
    $("workPhone").value=contact?.phone || "";
    $("workDelete").hidden=!contact;
    $("workEditor").showModal();
}
$("workSearch").oninput=renderContacts;
$("workAdd").onclick=()=>editContact(null);
for (const id of ["workOpen","workSettings"]) {
    $(id).onclick=()=>{
        $("workSearch").value="";
        renderContacts();
        $("workDialog").showModal();
    };
}
$("workForm").onsubmit=event=>{
    event.preventDefault();
    const name=$("workName").value.trim(),role=$("workRole").value.trim(),phone=$("workPhone").value.trim();
    if (!name || !role || !/\d/.test(phoneTarget(phone))) return;
    if (editingContact) Object.assign(editingContact,{name,role,phone});
    else state.contacts.push({name,role,phone});
    save();
    $("workSearch").value="";
    renderContacts();
    $("workEditor").close();
};
$("workDelete").onclick=()=>{
    if(!editingContact || !confirm(tr("Удалить контакт?")))return;
    state.contacts=state.contacts.filter(c=>c!==editingContact);
    save();
    renderContacts();
    $("workEditor").close();
};
