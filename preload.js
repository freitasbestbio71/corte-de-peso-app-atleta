const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  athletes: {
    getAll:  ()   => ipcRenderer.invoke('athletes:getAll'),
    create:  (a)  => ipcRenderer.invoke('athletes:create', a),
    update:  (a)  => ipcRenderer.invoke('athletes:update', a),
    delete:  (id) => ipcRenderer.invoke('athletes:delete', id),
  },
  weights: {
    getAll:       ()    => ipcRenderer.invoke('weights:getAll'),
    getByAthlete: (aid) => ipcRenderer.invoke('weights:getByAthlete', aid),
    upsert:       (w)   => ipcRenderer.invoke('weights:upsert', w),
    delete:       (id)  => ipcRenderer.invoke('weights:delete', id),
    deleteAll:    (aid) => ipcRenderer.invoke('weights:deleteAll', aid),
  },
  calls: {
    getAll:      ()    => ipcRenderer.invoke('calls:getAll'),
    create:      (c)   => ipcRenderer.invoke('calls:create', c),
    toggleDone:  (id)  => ipcRenderer.invoke('calls:toggleDone', id),
    delete:      (id)  => ipcRenderer.invoke('calls:delete', id),
    deleteAll:   (aid) => ipcRenderer.invoke('calls:deleteAll', aid),
  },
  settings: {
    getAll: ()     => ipcRenderer.invoke('settings:getAll'),
    set:    (k, v) => ipcRenderer.invoke('settings:set', k, v),
  },
  logo: {
    save:   (data) => ipcRenderer.invoke('logo:save', data),
    load:   ()     => ipcRenderer.invoke('logo:load'),
    delete: ()     => ipcRenderer.invoke('logo:delete'),
  },
  photo: {
    pick:   (aid)  => ipcRenderer.invoke('photo:pick', aid),
    load:   (p)    => ipcRenderer.invoke('photo:load', p),
    delete: (p)    => ipcRenderer.invoke('photo:delete', p),
  },
  openExternal: (url)           => ipcRenderer.invoke('shell:openExternal', url),
  saveImage:    (dataUrl, name) => ipcRenderer.invoke('image:save', dataUrl, name),
  getDbPath:    ()              => ipcRenderer.invoke('db:getPath'),
  deleteAll:    ()              => ipcRenderer.invoke('db:deleteAll'),
});
