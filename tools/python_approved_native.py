"""Native oracle: static owner-approved reference bodies only. No source input."""
import json
from copy import deepcopy

def oracle_2_0(water, travelers):
    stdout = []
    def print(value):
        stdout.append(value)
    share = water // travelers
    remaining = water % travelers
    print(share)
    print(remaining)
    return {"stdout": stdout, "returned": None}

def oracle_3_0(temperature):
    stdout = []
    def print(value):
        stdout.append(value)
    if temperature < 0:
        print("Мороз")
    elif temperature < 20:
        print("Прохладно")
    else:
        print("Тепло")
    return {"stdout": stdout, "returned": None}

def oracle_4_0():
    stdout = []
    def print(value):
        stdout.append(value)
    pack = ["Карта", "Камень", "Фонарь"]
    pack[1] = "Компас"
    print(pack[1])
    print(len(pack))
    return {"stdout": stdout, "returned": None}

def oracle_5_0(supplies):
    stdout = []
    def print(value):
        stdout.append(value)
    total = 0
    for amount in supplies:
        total += amount
    print(total)
    return {"stdout": stdout, "returned": None}

def oracle_5_1(supplies):
    stdout = []
    def print(value):
        stdout.append(value)
    total = 0
    for i in range(len(supplies)):
        total += supplies[i]
    print(total)
    return {"stdout": stdout, "returned": None}

def oracle_6_0(query):
    stdout = []
    def print(value):
        stdout.append(value)
    routes = {"Порт": 4, "Музей": 2}
    routes["Порт"] = 6
    print(routes.get(query, -1))
    print(len(routes))
    return {"stdout": stdout, "returned": None}

def oracle_6_1(query):
    stdout = []
    def print(value):
        stdout.append(value)
    routes = {"Порт": 4, "Музей": 2}
    routes["Порт"] = 6
    if query in routes:
        print(routes[query])
    else:
        print(-1)
    print(len(routes))
    return {"stdout": stdout, "returned": None}

def oracle_7_0(stops, costs, budget):
    stdout = []
    def print(value):
        stdout.append(value)
    def plan_trip(stops, costs, budget):
        total = 0
        for stop in stops:
            if stop not in costs:
                return -1
            total += costs[stop]
        if total > budget:
            return -1
        return total
    return {"stdout": stdout, "returned": plan_trip(stops, costs, budget)}

def oracle_7_1(stops, costs, budget):
    stdout = []
    def print(value):
        stdout.append(value)
    def plan_trip(stops, costs, budget):
        total = 0
        for stop in stops:
            distance = costs.get(stop, -1)
            if distance == -1:
                return -1
            total += distance
        if total > budget:
            return -1
        return total
    return {"stdout": stdout, "returned": plan_trip(stops, costs, budget)}

def oracle_7_2(stops, costs, budget):
    stdout = []
    def print(value):
        stdout.append(value)
    def plan_trip(stops, costs, budget):
        total = 0
        for stop in stops:
            if stop not in costs:
                return -1
            total += costs[stop]
            if total > budget:
                return -1
        return total
    return {"stdout": stdout, "returned": plan_trip(stops, costs, budget)}

TRUSTED_HASHES = {'python-02/0': 'cdf451664df30a42c785b7d6d13af020f1d63c067e9fc0f8439c108688c12d1d', 'python-03/0': 'f636cdbbd55e3e302554fe4fa06d2a6c464bdcd2993066fa2347c9e0f05f75d6', 'python-04/0': 'be1b2a0bd1dfd08de68d4903e8d10c98802184982d03590f1485d609808765f5', 'python-05/0': '37b33e239c6aca28f38706d382edb211e8df8f11e17ad3d1b2558886aab8ea09', 'python-05/1': 'fc5e963b06d8c9d5450bb62d9a0f0e257062cb86d7408f35da7dbc82577c5f46', 'python-06/0': 'a7237923f24d2a761e522722c99b9bb2eaa98fc6bc09f6bb1484f956b3e89e85', 'python-06/1': '7f2d08de000b5d99c4a207703a1762bd49bee6daa204d667259f90ca409a836d', 'python-07/0': '79703361c86a1a212e2d4fc220544bc2f4b217f5bb57eaf315b6dac425139f71', 'python-07/1': 'fa974bbd63ecb6c2c52ae47cecdeb4e678dea2e4a63c89e096334b0078e7aa66', 'python-07/2': '2727b12b57c5fa709616ed5a8ddb751c8041bb17f0833a9f66f3f515804e78f6'}
CASES = [('python-02', 0, 'oracle_2_0', {'overrides': {'water': 17, 'travelers': 5}}, [17, 5]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': 0, 'travelers': 5}}, [0, 5]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': 5, 'travelers': 5}}, [5, 5]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': 2, 'travelers': 5}}, [2, 5]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': 23, 'travelers': 4}}, [23, 4]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': -7, 'travelers': 3}}, [-7, 3]), ('python-02', 0, 'oracle_2_0', {'overrides': {'water': 7, 'travelers': -3}}, [7, -3]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': -20}}, [-20]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': -1}}, [-1]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 0}}, [0]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 1}}, [1]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 12}}, [12]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 19}}, [19]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 20}}, [20]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 21}}, [21]), ('python-03', 0, 'oracle_3_0', {'overrides': {'temperature': 40}}, [40]), ('python-04', 0, 'oracle_4_0', {}, []), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': []}}, [[]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [0]}}, [[0]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [7]}}, [[7]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [2, 3, 4]}}, [[2, 3, 4]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [1, 1, 1]}}, [[1, 1, 1]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [-2, 5, -3]}}, [[-2, 5, -3]]), ('python-05', 0, 'oracle_5_0', {'overrides': {'supplies': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]}}, [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': []}}, [[]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [0]}}, [[0]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [7]}}, [[7]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [2, 3, 4]}}, [[2, 3, 4]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [1, 1, 1]}}, [[1, 1, 1]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [-2, 5, -3]}}, [[-2, 5, -3]]), ('python-05', 1, 'oracle_5_1', {'overrides': {'supplies': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]}}, [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]]), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': 'Порт'}}, ['Порт']), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': 'Музей'}}, ['Музей']), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': 'Озеро'}}, ['Озеро']), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': ''}}, ['']), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': 'порт'}}, ['порт']), ('python-06', 0, 'oracle_6_0', {'overrides': {'query': '__class__'}}, ['__class__']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': 'Порт'}}, ['Порт']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': 'Музей'}}, ['Музей']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': 'Озеро'}}, ['Озеро']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': ''}}, ['']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': 'порт'}}, ['порт']), ('python-06', 1, 'oracle_6_1', {'overrides': {'query': '__class__'}}, ['__class__']), ('python-07', 0, 'oracle_7_0', {'arguments': ([], {}, 0)}, [[], {}, 0]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт'], {'Порт': 4}, 4)}, [['Порт'], {'Порт': 4}, 4]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт'], {'Порт': 4}, 3)}, [['Порт'], {'Порт': 4}, 3]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Озеро'], {'Порт': 4}, 100)}, [['Озеро'], {'Порт': 4}, 100]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт', 'Озеро'], {'Порт': 4}, 100)}, [['Порт', 'Озеро'], {'Порт': 4}, 100]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Порт', 'Порт'], {'Порт': 4}, 8)}, [['Порт', 'Порт'], {'Порт': 4}, 8]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6)}, [['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Лагерь'], {'Лагерь': 0}, 0)}, [['Лагерь'], {'Лагерь': 0}, 0]), ('python-07', 0, 'oracle_7_0', {'arguments': ([], {'Порт': 4}, 10)}, [[], {'Порт': 4}, 10]), ('python-07', 0, 'oracle_7_0', {'arguments': (['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32)}, [['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32]), ('python-07', 1, 'oracle_7_1', {'arguments': ([], {}, 0)}, [[], {}, 0]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт'], {'Порт': 4}, 4)}, [['Порт'], {'Порт': 4}, 4]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт'], {'Порт': 4}, 3)}, [['Порт'], {'Порт': 4}, 3]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Озеро'], {'Порт': 4}, 100)}, [['Озеро'], {'Порт': 4}, 100]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт', 'Озеро'], {'Порт': 4}, 100)}, [['Порт', 'Озеро'], {'Порт': 4}, 100]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Порт', 'Порт'], {'Порт': 4}, 8)}, [['Порт', 'Порт'], {'Порт': 4}, 8]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6)}, [['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Лагерь'], {'Лагерь': 0}, 0)}, [['Лагерь'], {'Лагерь': 0}, 0]), ('python-07', 1, 'oracle_7_1', {'arguments': ([], {'Порт': 4}, 10)}, [[], {'Порт': 4}, 10]), ('python-07', 1, 'oracle_7_1', {'arguments': (['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32)}, [['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32]), ('python-07', 2, 'oracle_7_2', {'arguments': ([], {}, 0)}, [[], {}, 0]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт'], {'Порт': 4}, 4)}, [['Порт'], {'Порт': 4}, 4]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт'], {'Порт': 4}, 3)}, [['Порт'], {'Порт': 4}, 3]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5)}, [['Порт', 'Музей'], {'Порт': 4, 'Музей': 2}, 5]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Озеро'], {'Порт': 4}, 100)}, [['Озеро'], {'Порт': 4}, 100]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт', 'Озеро'], {'Порт': 4}, 100)}, [['Порт', 'Озеро'], {'Порт': 4}, 100]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Порт', 'Порт'], {'Порт': 4}, 8)}, [['Порт', 'Порт'], {'Порт': 4}, 8]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6)}, [['Музей', 'Порт'], {'Порт': 4, 'Музей': 2}, 6]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Лагерь'], {'Лагерь': 0}, 0)}, [['Лагерь'], {'Лагерь': 0}, 0]), ('python-07', 2, 'oracle_7_2', {'arguments': ([], {'Порт': 4}, 10)}, [[], {'Порт': 4}, 10]), ('python-07', 2, 'oracle_7_2', {'arguments': (['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32)}, [['Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь', 'Лагерь'], {'Лагерь': 1}, 32])]

if __name__ == "__main__":
    results = []
    for mission, index, name, options, arguments in CASES:
        outcome = globals()[name](*deepcopy(arguments))
        results.append(dict(mission=mission, index=index, options=options, outcome=outcome))
    print(json.dumps(dict(hashes=TRUSTED_HASHES, results=results), ensure_ascii=True))
