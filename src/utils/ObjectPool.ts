export class ObjectPool<T extends Phaser.GameObjects.GameObject> {
  private pool: T[] = [];
  private scene: Phaser.Scene;
  private factory: () => T;
  private onGet?: (obj: T) => void;
  private onReturn?: (obj: T) => void;

  constructor(
    scene: Phaser.Scene,
    factory: () => T,
    initialSize = 10,
    onGet?: (obj: T) => void,
    onReturn?: (obj: T) => void,
  ) {
    this.scene = scene;
    this.factory = factory;
    this.onGet = onGet;
    this.onReturn = onReturn;
    for (let i = 0; i < initialSize; i++) {
      const obj = this.factory();
      obj.setActive(false);
      (obj as unknown as Phaser.GameObjects.Components.Visible).setVisible(false);
      this.pool.push(obj);
    }
  }

  get(): T {
    let obj = this.pool.find(o => !o.active);
    if (!obj) {
      obj = this.factory();
      this.pool.push(obj);
    }
    obj.setActive(true);
    (obj as unknown as Phaser.GameObjects.Components.Visible).setVisible(true);
    this.onGet?.(obj);
    return obj;
  }

  return(obj: T): void {
    obj.setActive(false);
    (obj as unknown as Phaser.GameObjects.Components.Visible).setVisible(false);
    this.onReturn?.(obj);
  }

  returnAll(): void {
    this.pool.forEach(obj => this.return(obj));
  }

  get size(): number { return this.pool.length; }
  get activeCount(): number { return this.pool.filter(o => o.active).length; }
}
